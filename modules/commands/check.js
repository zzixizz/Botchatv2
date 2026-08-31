"use strict";

module.exports.config = {
  name: "check",
  version: "3.0.0",
  hasPermssion: 0,
  credits: "DungUwU && Nghĩa && Fix",
  description: "Check tương tác ngày/tuần/toàn bộ",
  commandCategory: "Quản trị nhóm",
  usages: "[all/week/day/locmem/reset/box]",
  cooldowns: 5,
  dependencies: {
    fs: "",
    "moment-timezone": ""
  }
};

const fs = require("fs");
const moment = require("moment-timezone");

const DATA_PATH = __dirname + "/tuongtac/checktt/";

/* =========================================================
 * UTILS
 * ========================================================= */

function toID(id) {
  return String(id == null ? "" : id);
}

function ensurePath() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.mkdirSync(DATA_PATH, {
      recursive: true
    });
  }
}

function getBotID(api) {
  try {
    return toID(api.getCurrentUserID());
  } catch (e) {
    return "";
  }
}

function getAdminIDs(threadInfo) {
  if (!threadInfo || !Array.isArray(threadInfo.adminIDs)) {
    return [];
  }

  return threadInfo.adminIDs
    .map(item => {
      if (typeof item === "object" && item !== null) {
        return toID(
          item.id ||
          item.userID ||
          item.uid ||
          item.userId
        );
      }

      return toID(item);
    })
    .filter(Boolean);
}

function isAdmin(threadInfo, userID) {
  return getAdminIDs(threadInfo).includes(toID(userID));
}

function createData(today) {
  return {
    total: [],
    week: [],
    day: [],
    time: today,
    last: {
      time: today,
      day: [],
      week: []
    }
  };
}

function ensureArray(data, key) {
  if (!Array.isArray(data[key])) {
    data[key] = [];
  }
}

function ensureUser(data, type, userID) {
  userID = toID(userID);

  if (!userID) return;

  if (!data[type].some(item => toID(item.id) === userID)) {
    data[type].push({
      id: userID,
      count: 0
    });
  }
}

function getCount(data, userID) {
  const item = data.find(
    item => toID(item.id) === toID(userID)
  );

  return item
    ? Number(item.count || 0)
    : 0;
}

async function getUserName(Users, userID) {
  userID = toID(userID);

  if (!userID) {
    return "Facebook User";
  }

  try {
    if (Users && typeof Users.getNameUser === "function") {
      const name = await Users.getNameUser(userID);

      if (name) {
        return name;
      }
    }
  } catch (e) {}

  try {
    if (
      global.data &&
      global.data.userName &&
      typeof global.data.userName.get === "function"
    ) {
      const name = global.data.userName.get(userID);

      if (name) {
        return name;
      }
    }
  } catch (e) {}

  return "Facebook User";
}

async function getThreadInfo(api, Threads, threadID) {
  try {
    const info = await api.getThreadInfo(threadID);

    if (info) {
      return info;
    }
  } catch (e) {}

  try {
    if (Threads && typeof Threads.getData === "function") {
      const result = await Threads.getData(threadID);

      if (result && result.threadInfo) {
        return result.threadInfo;
      }
    }
  } catch (e) {}

  return {
    threadName: "Không có tên nhóm",
    adminIDs: [],
    participantIDs: []
  };
}

function getThreadName(threadInfo) {
  if (!threadInfo) {
    return "Không có tên nhóm";
  }

  return (
    threadInfo.threadName ||
    threadInfo.name ||
    threadInfo.threadNameText ||
    "Không có tên nhóm"
  );
}

/* =========================================================
 * FILE DATA
 * ========================================================= */

function loadFile(filePath, today) {
  try {
    if (!fs.existsSync(filePath)) {
      const data = createData(today);

      fs.writeFileSync(
        filePath,
        JSON.stringify(data, null, 4),
        "utf8"
      );

      return data;
    }

    const data = JSON.parse(
      fs.readFileSync(filePath, "utf8")
    );

    if (!data || typeof data !== "object") {
      return createData(today);
    }

    ensureArray(data, "total");
    ensureArray(data, "week");
    ensureArray(data, "day");

    if (!data.last || typeof data.last !== "object") {
      data.last = {
        time: data.time,
        day: [],
        week: []
      };
    }

    ensureArray(data.last, "day");
    ensureArray(data.last, "week");

    return data;
  } catch (e) {
    return createData(today);
  }
}

function saveFile(filePath, data) {
  try {
    fs.writeFileSync(
      filePath,
      JSON.stringify(data, null, 4),
      "utf8"
    );

    return true;
  } catch (e) {
    console.log(
      "[CHECK] Lỗi lưu dữ liệu:",
      e.message || e
    );

    return false;
  }
}

/* =========================================================
 * RESET
 * ========================================================= */

function resetPeriod(data, today) {
  const oldTime = Number(data.time);

  if (oldTime === Number(today)) {
    return false;
  }

  const oldDay = Array.isArray(data.day)
    ? data.day
    : [];

  const oldWeek = Array.isArray(data.week)
    ? data.week
    : [];

  data.last = {
    time: oldTime,
    day: oldDay.map(item => ({
      id: toID(item.id),
      count: Number(item.count || 0)
    })),
    week: oldWeek.map(item => ({
      id: toID(item.id),
      count: Number(item.count || 0)
    }))
  };

  data.day = oldDay.map(item => ({
    id: toID(item.id),
    count: 0
  }));

  /*
   * moment.day():
   * 0 = Chủ Nhật
   * 1 = Thứ Hai
   */
  if (Number(today) === 1) {
    data.week = oldWeek.map(item => ({
      id: toID(item.id),
      count: 0
    }));
  }

  data.time = Number(today);

  return true;
}

/* =========================================================
 * PROTECTED USER
 * ========================================================= */

function getProtectedIDs(botID) {
  const protectedIDs = new Set();

  if (botID) {
    protectedIDs.add(toID(botID));
  }

  if (
    global.config &&
    Array.isArray(global.config.ADMINBOT)
  ) {
    for (const id of global.config.ADMINBOT) {
      protectedIDs.add(toID(id));
    }
  }

  if (
    global.config &&
    Array.isArray(global.config.NDH)
  ) {
    for (const id of global.config.NDH) {
      protectedIDs.add(toID(id));
    }
  }

  return protectedIDs;
}

/* =========================================================
 * REMOVE USER
 * ========================================================= */

function removeUser(api, userID, threadID) {
  return new Promise((resolve, reject) => {
    let finished = false;

    const done = err => {
      if (finished) return;

      finished = true;

      if (err) {
        reject(err);
      } else {
        resolve();
      }
    };

    try {
      const result = api.removeUserFromGroup(
        userID,
        threadID,
        done
      );

      if (
        result &&
        typeof result.then === "function"
      ) {
        result
          .then(() => done())
          .catch(done);
      }
    } catch (e) {
      done(e);
    }

    setTimeout(() => {
      if (!finished) {
        finished = true;

        reject(
          new Error("API timeout")
        );
      }
    }, 15000);
  });
}

/* =========================================================
 * ONLOAD
 * ========================================================= */

module.exports.onLoad = function () {
  ensurePath();

  setInterval(() => {
    try {
      const today = moment
        .tz("Asia/Ho_Chi_Minh")
        .day();

      const files = fs.readdirSync(DATA_PATH);

      for (const file of files) {
        if (!file.endsWith(".json")) {
          continue;
        }

        const filePath = DATA_PATH + file;
        const data = loadFile(filePath, today);

        if (resetPeriod(data, today)) {
          saveFile(filePath, data);
        }
      }
    } catch (e) {
      console.log(
        "[CHECK] Auto reset error:",
        e.message || e
      );
    }
  }, 60 * 1000);
};

/* =========================================================
 * HANDLE EVENT
 * ========================================================= */

module.exports.handleEvent = async function ({
  api,
  event
}) {
  try {
    if (!event) return;

    if (event.isGroup === false) {
      return;
    }

    const threadID = toID(event.threadID);
    const senderID = toID(event.senderID);

    if (!threadID || !senderID) {
      return;
    }

    const botID = getBotID(api);

    if (botID && senderID === botID) {
      return;
    }

    ensurePath();

    const today = moment
      .tz("Asia/Ho_Chi_Minh")
      .day();

    const filePath =
      DATA_PATH + threadID + ".json";

    const data = loadFile(
      filePath,
      today
    );

    resetPeriod(data, today);

    ensureUser(data, "total", senderID);
    ensureUser(data, "week", senderID);
    ensureUser(data, "day", senderID);

    const totalUser = data.total.find(
      item => toID(item.id) === senderID
    );

    const weekUser = data.week.find(
      item => toID(item.id) === senderID
    );

    const dayUser = data.day.find(
      item => toID(item.id) === senderID
    );

    if (totalUser) {
      totalUser.count =
        Number(totalUser.count || 0) + 1;
    }

    if (weekUser) {
      weekUser.count =
        Number(weekUser.count || 0) + 1;
    }

    if (dayUser) {
      dayUser.count =
        Number(dayUser.count || 0) + 1;
    }

    if (botID) {
      data.total = data.total.filter(
        item => toID(item.id) !== botID
      );

      data.week = data.week.filter(
        item => toID(item.id) !== botID
      );

      data.day = data.day.filter(
        item => toID(item.id) !== botID
      );
    }

    saveFile(filePath, data);
  } catch (e) {
    console.log(
      "[CHECK HANDLE EVENT ERROR]",
      e.message || e
    );
  }
};

/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run = async function ({
  api,
  event,
  args,
  Users,
  Threads
}) {
  try {
    await new Promise(resolve =>
      setTimeout(resolve, 300)
    );

    ensurePath();

    const threadID = toID(event.threadID);
    const senderID = toID(event.senderID);
    const messageID = event.messageID;
    const botID = getBotID(api);

    const mentions = event.mentions || {};

    const today = moment
      .tz("Asia/Ho_Chi_Minh")
      .day();

    const filePath =
      DATA_PATH + threadID + ".json";

    if (!fs.existsSync(filePath)) {
      return api.sendMessage(
        "❌ Chưa có dữ liệu tương tác.",
        threadID,
        messageID
      );
    }

    const data = loadFile(
      filePath,
      today
    );

    if (resetPeriod(data, today)) {
      saveFile(filePath, data);
    }

    ensureArray(data, "total");
    ensureArray(data, "week");
    ensureArray(data, "day");

    const query =
      args && args[0]
        ? String(args[0]).toLowerCase()
        : "";

    /* =====================================================
     * BOX
     * ===================================================== */

    if (query === "box") {
      let body =
        String(event.body || "")
          .trim();

      body = body
        .replace(
          new RegExp(
            "^" +
            module.exports.config.name +
            "\\s*",
            "i"
          ),
          ""
        )
        .trim();

      const newArgs =
        body
          ? body.split(/\s+/).slice(1)
          : [];

      event.args = newArgs;

      try {
        return require("./box.js").run({
          api,
          event,
          args: newArgs,
          Users,
          Threads
        });
      } catch (e) {
        console.log(
          "[CHECK BOX ERROR]",
          e.message || e
        );

        return api.sendMessage(
          "❌ Không thể mở check box.",
          threadID,
          messageID
        );
      }
    }

    /* =====================================================
     * RESET
     * ===================================================== */

    if (query === "reset") {
      const threadInfo =
        await getThreadInfo(
          api,
          Threads,
          threadID
        );

      if (!isAdmin(threadInfo, senderID)) {
        return api.sendMessage(
          "❌ Bạn không đủ quyền hạn để reset dữ liệu.",
          threadID,
          messageID
        );
      }

      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        return api.sendMessage(
          "❌ Không thể reset dữ liệu.",
          threadID,
          messageID
        );
      }

      return api.sendMessage(
        "✅ Đã reset toàn bộ dữ liệu tương tác của nhóm.",
        threadID,
        messageID
      );
    }

    /* =====================================================
     * LOCMEM
     *
     * .check locmem 10
     * => Xóa thành viên có <= 10 tin nhắn
     * ===================================================== */

    if (
      query === "locmem" ||
      query === "locmen"
    ) {
      const minCount =
        Number(args[1]);

      if (
        !Number.isFinite(minCount) ||
        minCount < 0
      ) {
        return api.sendMessage(
          "❌ Vui lòng nhập số tin nhắn hợp lệ.\n\nVí dụ: .check locmem 10",
          threadID,
          messageID
        );
      }

      const threadInfo =
        await getThreadInfo(
          api,
          Threads,
          threadID
        );

      if (!isAdmin(threadInfo, senderID)) {
        return api.sendMessage(
          "❌ Bạn không đủ quyền hạn để lọc thành viên.",
          threadID,
          messageID
        );
      }

      const adminIDs =
        getAdminIDs(threadInfo);

      const protectedIDs =
        getProtectedIDs(botID);

      const participants =
        Array.isArray(threadInfo.participantIDs)
          ? threadInfo.participantIDs.map(toID)
          : [];

      if (!participants.length) {
        return api.sendMessage(
          "❌ Không lấy được danh sách thành viên nhóm.",
          threadID,
          messageID
        );
      }

      const targets = [];

      for (const userID of participants) {
        if (!userID) continue;

        if (protectedIDs.has(userID)) {
          continue;
        }

        if (adminIDs.includes(userID)) {
          continue;
        }

        const count =
          getCount(
            data.total,
            userID
          );

        if (count <= minCount) {
          const name =
            await getUserName(
              Users,
              userID
            );

          targets.push({
            id: userID,
            count,
            name
          });
        }
      }

      if (!targets.length) {
        return api.sendMessage(
          `✅ Không có thành viên nào có ≤ ${minCount} tin nhắn.`,
          threadID,
          messageID
        );
      }

      const success = [];
      const failed = [];

      for (const target of targets) {
        try {
          await removeUser(
            api,
            target.id,
            threadID
          );

          success.push(
            `${success.length + 1}. ${target.name} [ ${target.count} ]`
          );
        } catch (e) {
          failed.push(
            `${target.name} [ ${target.count} ]`
          );
        }

        await new Promise(resolve =>
          setTimeout(resolve, 1000)
        );
      }

      let result =
        `Đã xóa ${success.length} thành viên có ≤ ${minCount} tin nhắn.`;

      if (success.length) {
        result +=
          "\n\n" +
          success.join("\n");
      }

      if (failed.length) {
        result +=
          "\n\n⚠️ Không thể xóa:\n" +
          failed.join("\n");
      }

      return api.sendMessage(
        result,
        threadID,
        messageID
      );
    }

    /* =====================================================
     * TYPE
     * ===================================================== */

    let type = "total";

    if (
      query === "week" ||
      query === "-w"
    ) {
      type = "week";
    }

    if (
      query === "day" ||
      query === "-d"
    ) {
      type = "day";
    }

    if (
      query === "all" ||
      query === "-a"
    ) {
      type = "total";
    }

    const isList = [
      "all",
      "-a",
      "week",
      "-w",
      "day",
      "-d"
    ].includes(query);

    /* =====================================================
     * STORAGE
     * ===================================================== */

    let sourceData =
      Array.isArray(data[type])
        ? data[type]
        : [];

    if (botID) {
      sourceData =
        sourceData.filter(
          item =>
            toID(item.id) !== botID
        );
    }

    const storage = [];

    for (const item of sourceData) {
      const id = toID(item.id);

      if (!id) continue;

      const name =
        await getUserName(
          Users,
          id
        );

      storage.push({
        id,
        count:
          Number(item.count || 0),
        name
      });
    }

    storage.sort(
      (a, b) =>
        Number(b.count) -
        Number(a.count)
    );

    /* =====================================================
     * CHECK CÁ NHÂN
     * ===================================================== */

    if (!isList) {
      let UID = senderID;

      /*
       * Reply
       */
      if (
        event.type === "message_reply" &&
        event.messageReply &&
        event.messageReply.senderID
      ) {
        UID =
          toID(
            event.messageReply.senderID
          );
      }

      /*
       * Mention
       */
      const mentionIDs =
        Object.keys(mentions);

      if (mentionIDs.length === 1) {
        UID =
          toID(mentionIDs[0]);
      }

      if (botID && UID === botID) {
        return api.sendMessage(
          "❌ Bot không có dữ liệu tương tác.",
          threadID,
          messageID
        );
      }

      const totalCount =
        getCount(
          data.total,
          UID
        );

      const weekCount =
        getCount(
          data.week,
          UID
        );

      const dayCount =
        getCount(
          data.day,
          UID
        );

      const totalSorted =
        [...data.total]
          .filter(
            item =>
              !botID ||
              toID(item.id) !== botID
          )
          .sort(
            (a, b) =>
              Number(b.count || 0) -
              Number(a.count || 0)
          );

      const weekSorted =
        [...data.week]
          .filter(
            item =>
              !botID ||
              toID(item.id) !== botID
          )
          .sort(
            (a, b) =>
              Number(b.count || 0) -
              Number(a.count || 0)
          );

      const daySorted =
        [...data.day]
          .filter(
            item =>
              !botID ||
              toID(item.id) !== botID
          )
          .sort(
            (a, b) =>
              Number(b.count || 0) -
              Number(a.count || 0)
          );

      const rankTotal =
        totalSorted.findIndex(
          item =>
            toID(item.id) === UID
        ) + 1;

      const rankWeek =
        weekSorted.findIndex(
          item =>
            toID(item.id) === UID
        ) + 1;

      const rankDay =
        daySorted.findIndex(
          item =>
            toID(item.id) === UID
        ) + 1;

      const name =
        await getUserName(
          Users,
          UID
        );

      if (
        totalCount === 0 &&
        weekCount === 0 &&
        dayCount === 0
      ) {
        return api.sendMessage(
          "❌ Người dùng chưa có dữ liệu tương tác.",
          threadID,
          messageID
        );
      }

      /*
       * Lấy tên nhóm ở đây, trước khi build message.
       *
       * Fix lỗi mất tên nhóm.
       */
      const threadInfo =
        await getThreadInfo(
          api,
          Threads,
          threadID
        );

      const nameThread =
        getThreadName(
          threadInfo
        );

      let permission =
        "Thành Viên";

      if (
        global.config &&
        Array.isArray(
          global.config.ADMINBOT
        ) &&
        global.config.ADMINBOT
          .map(toID)
          .includes(UID)
      ) {
        permission =
          "Admin Bot";
      } else if (
        global.config &&
        Array.isArray(
          global.config.NDH
        ) &&
        global.config.NDH
          .map(toID)
          .includes(UID)
      ) {
        permission =
          "Người Thuê Bot";
      } else if (
        isAdmin(
          threadInfo,
          UID
        )
      ) {
        permission =
          "Quản Trị Viên";
      }

      const msg =
`${nameThread}
───────────────
👤 Tên: ${name}
🎖️ Chức Vụ: ${permission}
📝 Profile: https://www.facebook.com/profile.php?id=${UID}
───────────────
💬 Tin Nhắn Trong Ngày: ${dayCount}
🥇 Hạng Trong Ngày: ${rankDay > 0 ? rankDay : "N/A"}
───────────────
💬 Tin Nhắn Trong Tuần: ${weekCount}
🥈 Hạng Trong Tuần: ${rankWeek > 0 ? rankWeek : "N/A"}
───────────────
💬 Tổng Tin Nhắn: ${totalCount}
🏆 Hạng Tổng: ${rankTotal > 0 ? rankTotal : "N/A"}

📌 Thả cảm xúc "❤️" tin nhắn này để xem tổng tin nhắn của toàn bộ thành viên trong nhóm.`;

      return api.sendMessage(
        msg,
        threadID,
        (error, info) => {
          if (
            error ||
            !info ||
            !info.messageID
          ) {
            return;
          }

          if (
            !global.client.handleReaction
          ) {
            global.client.handleReaction = [];
          }

          global.client.handleReaction.push({
            name:
              module.exports.config.name,
            messageID:
              info.messageID,
            sid:
              senderID
          });
        }
      );
    }

    /* =====================================================
     * HEADER
     *
     * GIỮ NGUYÊN PREVIEW
     * ===================================================== */

    let header = "";

    if (type === "total") {
      header =
        "[ Kiểm Tra Tất Cả Tin Nhắn ]\n" +
        "───────────────";
    }

    if (type === "week") {
      header =
        "==== 𝗖𝗛𝗘𝗖𝗞_𝗪𝗘𝗘𝗞 ====";
    }

    if (type === "day") {
      header =
        "==== 𝗖𝗛𝗘𝗖𝗞_𝗗𝗔𝗬 ====";
    }

    let body = "";

    if (storage.length === 0) {
      body =
        "Chưa có dữ liệu tương tác.";
    } else {
      body =
        storage
          .map(
            (item, index) =>
              `${index + 1}. ${item.name} [ ${item.count} ]`
          )
          .join("\n");
    }

    const totalMessages =
      storage.reduce(
        (sum, item) =>
          sum +
          Number(item.count || 0),
        0
      );

    let footer =
      `\n\n💬 Tổng Tin Nhắn: ${totalMessages}`;

    if (type === "total") {
      const myRank =
        storage.findIndex(
          item =>
            toID(item.id) === senderID
        );

      footer +=
        `\n🏆 Bạn hiện đang đứng ở hạng: ${
          myRank === -1
            ? "N/A"
            : myRank + 1
        }`;
    }

    if (type === "total") {
      footer +=
        `\n──────────────
📌 Hướng dẫn lọc thành viên:
🍓 Reply tin nhắn này theo số thứ tự để xóa thành viên khỏi nhóm.
🍓 ${global.config.PREFIX}check locmen + số tin nhắn để xóa thành viên.
🍓 ${global.config.PREFIX}check reset -> reset dữ liệu.
→ ${global.config.PREFIX}check box -> xem thông tin nhóm.`;
    }

    const msg =
      `${header}\n${body}${footer}`;

    return api.sendMessage(
      msg,
      threadID,
      (error, info) => {
        if (
          error ||
          !info ||
          !info.messageID
        ) {
          return;
        }

        /*
         * Reply số thứ tự để kick.
         */
        if (type === "total") {
          if (
            !global.client.handleReply
          ) {
            global.client.handleReply = [];
          }

          global.client.handleReply.push({
            name:
              module.exports.config.name,

            messageID:
              info.messageID,

            tag:
              "locmem",

            thread:
              threadID,

            author:
              senderID,

            storage:
              storage.map(item => ({
                id:
                  toID(item.id),

                count:
                  Number(item.count || 0),

                name:
                  item.name
              }))
          });
        }

        /*
         * Reaction ❤️
         */
        if (
          !global.client.handleReaction
        ) {
          global.client.handleReaction = [];
        }

        global.client.handleReaction.push({
          name:
            module.exports.config.name,

          messageID:
            info.messageID,

          sid:
            senderID
        });
      }
    );
  } catch (e) {
    console.log(
      "[CHECK RUN ERROR]",
      e
    );

    return api.sendMessage(
      "❌ Lỗi check: " +
      (e.message || e),
      event.threadID,
      event.messageID
    );
  }
};

/* =========================================================
 * HANDLE REPLY
 *
 * Reply:
 * 1
 * hoặc:
 * 1 2 3
 * hoặc:
 * @mention
 *
 * => kick thành viên
 * ========================================================= */

module.exports.handleReply = async function ({
  api,
  event,
  handleReply,
  Threads
}) {
  try {
    const threadID =
      toID(event.threadID);

    const senderID =
      toID(event.senderID);

    if (
      !handleReply ||
      !Array.isArray(handleReply.storage)
    ) {
      return api.sendMessage(
        "❌ Dữ liệu check đã hết hạn. Hãy dùng lại .check all",
        threadID,
        event.messageID
      );
    }

    const threadInfo =
      await getThreadInfo(
        api,
        Threads,
        threadID
      );

    const adminIDs =
      getAdminIDs(threadInfo);

    const botID =
      getBotID(api);

    /*
     * Chỉ admin nhóm được kick.
     */
    if (!adminIDs.includes(senderID)) {
      return api.sendMessage(
        "❌ Bạn không đủ quyền hạn để lọc thành viên.",
        threadID,
        event.messageID
      );
    }

    /*
     * Bot phải là admin.
     */
    if (
      botID &&
      !adminIDs.includes(botID)
    ) {
      return api.sendMessage(
        "❌ Bot cần quyền quản trị viên để xóa thành viên.",
        threadID,
        event.messageID
      );
    }

    let text =
      String(event.body || "")
        .trim();

    if (!text) {
      return api.sendMessage(
        "❌ Vui lòng reply bằng số thứ tự.\n\nVí dụ: 1 hoặc 1 2 3",
        threadID,
        event.messageID
      );
    }

    /*
     * Hỗ trợ:
     * 1
     * 1 2 3
     * 1,2,3
     */
    const numbers =
      text
        .replace(/,/g, " ")
        .split(/\s+/)
        .map(Number)
        .filter(
          number =>
            Number.isInteger(number) &&
            number > 0
        );

    /*
     * Nếu không có số nhưng có mention
     * thì kick người được mention.
     */
    const mentionIDs =
      Object.keys(
        event.mentions || {}
      ).map(toID);

    if (
      !numbers.length &&
      mentionIDs.length
    ) {
      for (const id of mentionIDs) {
        const index =
          handleReply.storage.findIndex(
            item =>
              toID(item.id) === id
          );

        if (index !== -1) {
          numbers.push(index + 1);
        }
      }
    }

    if (!numbers.length) {
      return api.sendMessage(
        "❌ Số thứ tự không hợp lệ.\n\nVí dụ: reply 1 hoặc reply 1 2 3",
        threadID,
        event.messageID
      );
    }

    const uniqueNumbers =
      [...new Set(numbers)];

    const protectedIDs =
      getProtectedIDs(botID);

    const success = [];
    const failed = [];

    for (const number of uniqueNumbers) {
      const index =
        number - 1;

      if (
        index < 0 ||
        index >=
          handleReply.storage.length
      ) {
        failed.push(
          `${number}. Không tồn tại`
        );

        continue;
      }

      const target =
        handleReply.storage[index];

      if (
        !target ||
        !target.id
      ) {
        failed.push(
          `${number}. Không tìm thấy ID`
        );

        continue;
      }

      const targetID =
        toID(target.id);

      const targetName =
        target.name ||
        "Facebook User";

      if (
        protectedIDs.has(targetID)
      ) {
        failed.push(
          `${number}. ${targetName} - không thể xóa`
        );

        continue;
      }

      if (
        adminIDs.includes(targetID)
      ) {
        failed.push(
          `${number}. ${targetName} - là quản trị viên`
        );

        continue;
      }

      try {
        await removeUser(
          api,
          targetID,
          threadID
        );

        success.push(
          `${number}. ${targetName} [ ${Number(target.count || 0)} ]`
        );
      } catch (e) {
        failed.push(
          `${number}. ${targetName} - không thể xóa`
        );
      }

      await new Promise(resolve =>
        setTimeout(resolve, 1000)
      );
    }

    let result =
      `Đã xóa ${success.length} người dùng thành công, thất bại ${failed.length}`;

    if (success.length) {
      result +=
        "\n\n" +
        success.join("\n");
    }

    if (failed.length) {
      result +=
        "\n\n⚠️ Không xóa được:\n" +
        failed.join("\n");
    }

    return api.sendMessage(
      result,
      threadID,
      event.messageID
    );
  } catch (e) {
    console.log(
      "[CHECK HANDLE REPLY ERROR]",
      e
    );

    return api.sendMessage(
      "❌ Lỗi khi lọc thành viên:\n" +
      (e.message || e),
      event.threadID,
      event.messageID
    );
  }
};

/* =========================================================
 * HANDLE REACTION
 *
 * ❤️ => xem toàn bộ tương tác
 * ========================================================= */

module.exports.handleReaction = async function ({
  event,
  api,
  handleReaction,
  Users,
  Threads
}) {
  try {
    if (!handleReaction) {
      return;
    }

    const userID =
      toID(event.userID);

    const sid =
      toID(handleReaction.sid);

    if (userID !== sid) {
      return;
    }

    const reaction =
      String(event.reaction || "");

    if (
      reaction !== "❤" &&
      reaction !== "❤️" &&
      reaction !== "♥️" &&
      reaction !== "♥"
    ) {
      return;
    }

    const threadID =
      toID(event.threadID);

    const botID =
      getBotID(api);

    const filePath =
      DATA_PATH +
      threadID +
      ".json";

    if (!fs.existsSync(filePath)) {
      return;
    }

    const today =
      moment
        .tz("Asia/Ho_Chi_Minh")
        .day();

    const data =
      loadFile(
        filePath,
        today
      );

    if (
      resetPeriod(
        data,
        today
      )
    ) {
      saveFile(
        filePath,
        data
      );
    }

    let total =
      Array.isArray(data.total)
        ? data.total
        : [];

    if (botID) {
      total =
        total.filter(
          item =>
            toID(item.id) !== botID
        );
    }

    const sorted =
      [...total].sort(
        (a, b) =>
          Number(b.count || 0) -
          Number(a.count || 0)
      );

    try {
      api.unsendMessage(
        handleReaction.messageID
      );
    } catch (e) {}

    /*
     * Lấy tên nhóm ngay tại reaction.
     * Đây là phần fix lỗi mất tên nhóm.
     */
    const threadInfo =
      await getThreadInfo(
        api,
        Threads,
        threadID
      );

    const nameThread =
      getThreadName(
        threadInfo
      );

    const list = [];

    for (const item of sorted) {
      const id =
        toID(item.id);

      const name =
        await getUserName(
          Users,
          id
        );

      list.push(
        `${list.length + 1}. ${name} [ ${Number(item.count || 0)} ]`
      );
    }

    const totalMessages =
      sorted.reduce(
        (sum, item) =>
          sum +
          Number(item.count || 0),
        0
      );

    const rank =
      sorted.findIndex(
        item =>
          toID(item.id) ===
          userID
      ) + 1;

    const prefix =
      global.config.PREFIX ||
      ".";

    const body =
      list.length
        ? list.join("\n")
        : "Chưa có dữ liệu.";

    /*
     * GIỮ NGUYÊN PREVIEW
     */
    const msg =
`${nameThread}
[ Kiểm Tra Tất Cả Tin Nhắn ]
───────────────
${body}

💬 Tổng Tin Nhắn: ${totalMessages}
🏆 Bạn hiện đang đứng ở hạng: ${
      rank > 0
        ? rank
        : "N/A"
    }
──────────────
📌 Hướng dẫn lọc thành viên:
🍓 Reply tin nhắn này theo số thứ tự để xóa thành viên khỏi nhóm.
🍓 ${prefix}check locmen + số tin nhắn để xóa thành viên.
🍓 ${prefix}check reset -> reset dữ liệu.
→ ${prefix}check box -> xem thông tin nhóm.`;

    return api.sendMessage(
      msg,
      threadID,
      (err, info) => {
        if (
          err ||
          !info ||
          !info.messageID
        ) {
          return;
        }

        if (
          !global.client.handleReply
        ) {
          global.client.handleReply = [];
        }

        global.client.handleReply.push({
          name:
            module.exports.config.name,

          messageID:
            info.messageID,

          tag:
            "locmem",

          thread:
            threadID,

          author:
            userID,

          storage:
            sorted.map(item => ({
              id:
                toID(item.id),

              count:
                Number(
                  item.count || 0
                ),

              name:
                "Facebook User"
            }))
        });
      }
    );
  } catch (e) {
    console.log(
      "[CHECK HANDLE REACTION ERROR]",
      e
    );
  }
};