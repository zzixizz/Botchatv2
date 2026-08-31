module.exports.config = {
  name: "console",
  version: "1.0.2",
  hasPermssion: 3,
  credits: "JRT",
  description: "Làm cho console đẹp hơn",
  commandCategory: "ADMIN",
  usages: "console",
  cooldowns: 0
};

module.exports.handleEvent = async function ({ api, args, Users, event, Threads, utils, client }) {
  const { threadID, senderID, body } = event;

  // Bỏ qua tin nhắn từ chính BOT
  if (senderID == global.data.botID) return;

  // Kiểm tra cài đặt tắt console của nhóm
  const thread = global.data.threadData.get(threadID) || {};
  if (thread["console"] === true) return;

  const chalk = require('chalk');
  const moment = require("moment-timezone");
  const time = moment.tz("Asia/Ho_Chi_Minh").format("LLLL");

  // An toàn khi lấy thông tin nhóm & người dùng (chống crash nếu là DM hoặc chưa lưu cache)
  const threadInfo = global.data.threadInfo.get(threadID);
  const nameBox = threadInfo?.threadName || "Nhắn riêng / Tên không tồn tại";
  const nameUser = (await Users.getNameUser(senderID)) || "Người dùng Facebook";
  const msg = body || "Ảnh, video hoặc kí tự đặc biệt";

  // Danh sách màu ngẫu nhiên
  const colors = [
    "FF9900", "FFFF33", "33FFFF", "FF99FF", "FF3366", "FFFF66", "FF00FF", 
    "66FF99", "00CCFF", "FF0099", "FF0066", "7900FF", "93FFD8", "CFFFDC", 
    "FF5B00", "3B44F6", "A6D1E6", "7F5283", "A66CFF", "F05454", "FCF8E8", 
    "94B49F", "47B5FF", "B8FFF9", "42C2FF", "FF7396"
  ];

  const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];

  // In thông tin ra Console
  console.log(
    chalk.hex("#" + getRandomColor())(`[📌]→ Tên nhóm: ${nameBox}\n`) +
    chalk.hex("#" + getRandomColor())(`[🆔]→ ID nhóm: ${threadID}\n`) +
    chalk.hex("#" + getRandomColor())(`[💢]→ Tên người dùng: ${nameUser}\n`) +
    chalk.hex("#" + getRandomColor())(`[🆔]→ ID người dùng: ${senderID}\n`) +
    chalk.hex("#" + getRandomColor())(`[💭]→ Nội dung: ${msg}\n`) +
    chalk.hex("#" + getRandomColor())(`[ ${time} ]\n`) +
    chalk.hex("#" + getRandomColor())(`◆━━━━━━◆🌸HungPrcd🌸◆━━━━━━◆\n`)
  );
};

module.exports.run = async function ({ api, args, Users, event, Threads, utils, client }) {

};
