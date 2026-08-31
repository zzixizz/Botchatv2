const axios = require('axios');

module.exports.config = {
    name: "tachnen",
    version: "1.3.0",
    hasPermission: 0,
    credits: "LunarKrystal",
    description: "Xóa nền ảnh",
    commandCategory: "Utility",
    usages: "[Reply ảnh hoặc dán link ảnh]",
    cooldowns: 5
};

module.exports.run = async function ({ api, event, args }) {
    const { threadID, messageID, messageReply, type } = event;
    let imageUrl = "";

    if (type === "message_reply" && messageReply.attachments?.[0]?.type === "photo") {
        imageUrl = messageReply.attachments[0].url;
    } else if (args[0]?.startsWith("http")) {
        imageUrl = args[0];
    }

    if (!imageUrl) return api.sendMessage("📸 Reply 1 ảnh hoặc dán link để xóa nền!", threadID, messageID);

    try {
        api.sendMessage("⏳ Đang xử lý xóa nền...", threadID, messageID);
        const response = await axios.get(`https://lvdpurple.site/api/removebg?url=${encodeURIComponent(imageUrl)}`, { responseType: 'stream' });

        return api.sendMessage({
            body: "",
            attachment: response.data
        }, threadID, messageID);

    } catch (error) {
        console.error(error);
        api.sendMessage(`❌ Lỗi khi xử lý ảnh: ${error.message}`, threadID, messageID);
    }
};