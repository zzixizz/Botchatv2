const axios = require('axios');

module.exports.config = {
    name: "nhapcode",
    version: "6.0.0",
    hasPermssion: 0,
    credits: "Gemini",
    description: "Tự động nhập code Play Together (Tối ưu Replit/Không cần Puppeteer)",
    commandCategory: "GAME",
    usages: "[Mã_Code] [ID_Tài_Khoản]",
    cooldowns: 5
};

module.exports.run = async function({ api, event, args }) {
    const { threadID, messageID } = event;

    if (args.length < 2) {
        return api.sendMessage(
            "⚠️ Vui lòng nhập đúng cú pháp!\n" +
            "👉 Cú pháp: /nhapcode [Mã_Code] [ID_Tài_Khoản]\n" +
            "📌 Ví dụ: /nhapcode HAPPY2026 123456789", 
            threadID, 
            messageID
        );
    }

    const giftcode = args[0].trim().toUpperCase();
    const userId = args[1].trim();

    api.sendMessage(`⏳ Đang xử lý nhập code [ ${giftcode} ] cho ID [ ${userId} ]...`, threadID, messageID);

    try {
        // Gửi Yêu Cầu Trực Tiếp Qua Endpoint API Của Game
        const res = await axios({
            method: 'POST',
            url: 'https://coupon.haegin.kr/api/coupon',
            data: {
                gamecode: "playtogether",
                coupon: giftcode,
                nickname: userId
            },
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Origin': 'https://coupon.haegin.kr',
                'Referer': 'https://coupon.haegin.kr/playtogether'
            },
            timeout: 10000
        });

        const data = res.data;

        if (data.status === 200 || data.code === 0 || data.result === true) {
            return api.sendMessage(
                `✅ NHẬP CODE THÀNH CÔNG!\n` +
                `────────────────\n` +
                `🎮 ID Tài khoản: ${userId}\n` +
                `🎁 Mã Giftcode: ${giftcode}\n` +
                `📬 Vật phẩm đã được gửi vào Hộp thư trong game!`,
                threadID,
                messageID
            );
        } else {
            const msgFailed = data.message || data.msg || "Mã code không đúng, đã hết hạn hoặc đã được sử dụng.";
            return api.sendMessage(
                `❌ NHẬP CODE THẤT BẠI!\n` +
                `────────────────\n` +
                `🎮 ID Tài khoản: ${userId}\n` +
                `🎁 Mã Giftcode: ${giftcode}\n` +
                `⚠️ Phản hồi: ${msgFailed}`,
                threadID,
                messageID
            );
        }

    } catch (error) {
        if (error.response && error.response.data) {
            const serverMsg = error.response.data.message || error.response.data.msg || "Mã code không hợp lệ.";
            return api.sendMessage(
                `❌ LỖI TỪ SERVER GAME:\n` +
                `👉 ${serverMsg}\n` +
                `📌 Vui lòng kiểm tra lại ID tài khoản và Mã code.`,
                threadID,
                messageID
            );
        }

        return api.sendMessage(
            "❌ Không thể kết nối tới Server game. Vui lòng kiểm tra lại ID tài khoản hoặc thử lại sau!", 
            threadID, 
            messageID
        );
    }
};