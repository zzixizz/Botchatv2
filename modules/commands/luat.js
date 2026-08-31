module.exports.config = {
  name: "luat",
  version: "1.0.1",
  hasPermssion: 0,
  credits: "Mirai Bot",
  description: "Gửi nội quy / luật của box chat (Noprefix)",
  commandCategory: "Nhóm",
  usages: "Gõ 'luat' hoặc 'nội quy' để xem",
  cooldowns: 5
};

module.exports.handleEvent = async function({ api, event }) {
  if (!event.body) return;

  const body = event.body.toLowerCase().trim();

  // Kiểm tra xem tin nhắn có đúng là chữ "luat" hoặc "nội quy" / "noi quy" không
  if (body === "luat" || body === "luật" || body === "nội quy" || body === "noi quy") {
    const luatBox = 
`✨ NỘI QUY BOX CHAT ✨

☁️ 1. Gth + show + set bd kèm năm sinh (k fake tuổi, ảnh phạm luật kick).
🖤 2. Không gây var + lăng mạ hay chửi + không gửi ảnh 18+.
☁️ 3. Không bơ Qtv hoặc TVC, TVM.
🖤 4. Tv tương tác đều không tuyển cá cảnh.
☁️ 5. Không spam icon, đổi nền, tên box.
🖤 6. Không tuyển tv trong box, không tag thêm bb vào trừ QTV.
🖤 7. Không tag mn khi không có gì qtr trừ QTV.
☁️ 8. Lâu lâu rảnh box có ghép đôi.
☁️ 9. Tôn trọng các tv trong box.
🖤 10. Có xin vô thì có xin ra.

📌 LƯU Ý:
⚠️ Vi Phạm kick thẳng ⚠️

💖 Welcome to Box Chat 💖`;

    return api.sendMessage(luatBox, event.threadID, event.messageID);
  }
};

module.exports.run = async function({ api, event }) {
  // Lệnh có thể dùng được cả khi gõ lệnh kèm prefix (ví dụ: !luat)
  return this.handleEvent({ api, event });
};
