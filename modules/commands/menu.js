module.exports.config = {
  name: 'menu',
  version: '1.1.1',
  hasPermssion: 0,
  credits: 'DC-Nam mod by Vtuan',
  description: 'Xem danh sách nhóm lệnh, thông tin lệnh',
  commandCategory: 'Nhóm',
  usages: '[...name commands|all]',
  cooldowns: 5,

  envConfig: {
    autoUnsend: {
      status: true,
      timeOut: 60
    },
    sendAttachments: {
      status: false,
      random: true,
      url: 'https://i.imgur.com/LKkw8SL.jpg'
    }
  }
};

const menuConfig = global.config?.menu || {};

const autoUnsend =
  menuConfig.autoUnsend ||
  module.exports.config.envConfig.autoUnsend;

const sendAttachments =
  menuConfig.sendAttachments ||
  module.exports.config.envConfig.sendAttachments;

const {
  findBestMatch
} = require('string-similarity');


// ====================
// RUN
// ====================

module.exports.run = async function ({
  api,
  event,
  args
}) {

  const {
    sendMessage: send,
    unsendMessage: un
  } = api;

  const {
    threadID: tid,
    messageID: mid,
    senderID: sid
  } = event;

  const cmds = global.client.commands;


  // Xem thông tin command
  if (args.length > 0) {

    const commandName = args.join(' ');
    const command = cmds.get(commandName);

    if (typeof command === 'object') {

      const body = infoCmds(command.config);

      return send(
        sendAttachments.status ? { body } : body,
        tid,
        mid
      );
    }


    // Menu all
    if (args[0].toLowerCase() === 'all') {

      let txt = `🌸 MENU ALL

`;

      let count = 0;

      for (const cmd of cmds.values()) {

        const {
          name,
          description
        } = cmd.config;

        txt += `${++count}. ${name}
   ${description || 'Chưa có mô tả'}

`;
      }

      txt += `🌸 Tổng: ${cmds.size} lệnh`;

      const msg = sendAttachments.status
        ? { body: txt }
        : txt;

      return send(msg, tid, (a, b) => {

        if (autoUnsend.status) {
          setTimeout(
            () => un(b.messageID),
            autoUnsend.timeOut * 1000
          );
        }

      });
    }


    // Tìm command gần giống
    const commandNames = [];

    for (const cmd of cmds.values()) {
      commandNames.push(cmd.config.name);
    }

    if (commandNames.length > 0) {

      const similarly = findBestMatch(
        commandName,
        commandNames
      );

      if (similarly.bestMatch.rating >= 0.3) {

        return send(
          `🌸 Không tìm thấy lệnh "${commandName}"

Có phải bạn muốn dùng "${similarly.bestMatch.target}" không?`,
          tid,
          mid
        );
      }
    }

    return;
  }


  // ====================
  // MENU CHÍNH
  // ====================

  const data = commandsGroup();

  let txt = `🌸 MENU BOT 🌸

`;

  let count = 0;

  for (const {
    commandCategory,
    commandsName
  } of data) {

    txt += `${++count}. ${commandCategory} - ${commandsName.length} lệnh
`;
  }

  txt += `
🌸 Tổng: ${cmds.size} lệnh
🌸 Reply số để xem
🌸 Tự xoá sau: ${autoUnsend.timeOut}s`;


  const msg = sendAttachments.status
    ? { body: txt }
    : txt;


  send(msg, tid, (a, b) => {

    global.client.handleReply.push({
      name: this.config.name,
      messageID: b.messageID,
      author: sid,
      case: 'infoGr',
      data
    });

    if (autoUnsend.status) {

      setTimeout(
        () => un(b.messageID),
        autoUnsend.timeOut * 1000
      );

    }
  });
};


// ====================
// HANDLE REPLY
// ====================

module.exports.handleReply = async function ({
  handleReply: reply,
  api,
  event
}) {

  const {
    sendMessage: send,
    unsendMessage: un
  } = api;

  const {
    threadID: tid,
    messageID: mid,
    senderID: sid,
    args
  } = event;


  if (sid != reply.author) {

    return send(
      '🌸 Menu này không dành cho bạn nha',
      tid,
      mid
    );
  }


  switch (reply.case) {

    // Chọn nhóm
    case 'infoGr': {

      const index = parseInt(args[0]) - 1;
      const data = reply.data[index];

      if (!data) {

        return send(
          `🌸 Số "${args[0]}" không hợp lệ`,
          tid,
          mid
        );
      }

      un(reply.messageID);

      let txt =
        `🌸 ${data.commandCategory} 🌸

`;

      let count = 0;

      for (const name of data.commandsName) {
        txt += `${++count}. ${name}
`;
      }

      txt += `
🌸 Reply số để xem chi tiết
🌸 Tự xoá sau: ${autoUnsend.timeOut}s`;

      const msg = sendAttachments.status
        ? { body: txt }
        : txt;

      send(msg, tid, (a, b) => {

        global.client.handleReply.push({
          name: this.config.name,
          messageID: b.messageID,
          author: sid,
          case: 'infoCmds',
          data: data.commandsName
        });

        if (autoUnsend.status) {

          setTimeout(
            () => un(b.messageID),
            autoUnsend.timeOut * 1000
          );

        }
      });

      break;
    }


    // Chọn command
    case 'infoCmds': {

      const index = parseInt(args[0]) - 1;

      const command =
        global.client.commands.get(
          reply.data[index]
        );

      if (typeof command !== 'object') {

        return send(
          `🌸 Số "${args[0]}" không hợp lệ`,
          tid,
          mid
        );
      }

      un(reply.messageID);

      const body = infoCmds(command.config);

      const msg = sendAttachments.status
        ? { body }
        : body;

      return send(msg, tid, mid);
    }


    default:
      break;
  }
};


// ====================
// GROUP COMMAND
// ====================

function commandsGroup() {

  const array = [];

  for (const cmd of global.client.commands.values()) {

    const {
      name,
      commandCategory
    } = cmd.config;

    const find = array.find(
      item =>
        item.commandCategory === commandCategory
    );

    if (!find) {

      array.push({
        commandCategory,
        commandsName: [name]
      });

    } else {

      find.commandsName.push(name);
    }
  }

  array.sort(
    (a, b) =>
      b.commandsName.length -
      a.commandsName.length
  );

  return array;
}


// ====================
// COMMAND INFO
// ====================

function infoCmds(config = {}) {

  return `🌸 ${config.name || 'Unknown'} 🌸

Phiên bản: ${config.version || 'N/A'}
Quyền hạn: ${premssionTxt(config.hasPermssion)}
Tác giả: ${config.credits || 'N/A'}
Mô tả: ${config.description || 'N/A'}
Nhóm: ${config.commandCategory || 'N/A'}
Cách dùng: ${config.usages || 'N/A'}
Cooldown: ${config.cooldowns || 0}s`;
}


// ====================
// PERMISSION
// ====================

function premssionTxt(permission) {

  switch (permission) {

    case 0:
      return 'Thành viên';

    case 1:
      return 'Quản trị viên nhóm';

    case 2:
      return 'Người điều hành Bot';

    default:
      return 'ADMINBOT';
  }
}