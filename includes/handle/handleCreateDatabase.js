module.exports = function ({ Users, Threads, Currencies }) {
    const logger = require("../../utils/log.js");
    return async function ({ event }) {
        const { allUserID, allCurrenciesID, allThreadID, userName, threadInfo } = global.data; 
        const { autoCreateDB } = global.config;
        if (autoCreateDB == ![]) return;

        var { senderID, threadID } = event;
        senderID = String(senderID);
        threadID = String(threadID);

        // Xác định xem đây có phải là nhóm hay không
        const isGroup = event.isGroup === true || threadID !== senderID;

        try {
            // ==========================================
            // 1. TẠO DỮ LIỆU NHÓM (Chỉ chạy khi là nhóm)
            // ==========================================
            if (isGroup && !allThreadID.includes(threadID)) {
                try {
                    const threadIn4 = await Threads.getInfo(threadID);
                    const setting = {
                        threadName: threadIn4.threadName || "Nhóm không tên",
                        adminIDs: threadIn4.adminIDs || [],
                        participantIDs: threadIn4.participantIDs || [],
                        isGroup: true
                    };

                    allThreadID.push(threadID);
                    threadInfo.set(threadID, setting);

                    await Threads.setData(threadID, {
                        threadInfo: setting,
                        data: {}
                    });

                    const dataUser = global.data.allUserID;
                    if (Array.isArray(threadIn4.userInfo)) {
                        for (const singleData of threadIn4.userInfo) {
                            if (singleData.gender != undefined) {
                                const uID = String(singleData.id);
                                const uName = singleData.name || "Người dùng Facebook";
                                userName.set(uID, uName);

                                try {
                                    if (dataUser.includes(uID)) {
                                        await Users.setData(uID, { 'name': uName });
                                    } else {
                                        await Users.createData(uID, {
                                            'name': uName,
                                            'gender': singleData.gender,
                                            'data': {}
                                        });
                                        dataUser.push(uID);
                                        logger(global.getText('handleCreateDatabase', 'newUser', uID), 'USER');
                                    }
                                } catch (e) { console.log(e); }
                            }
                        }
                    }
                    logger(global.getText('handleCreateDatabase', 'newThread', threadID), 'THREAD');
                } catch (e) {
                    console.log(`[CREATE THREAD DATA ERROR] Không thể tạo dữ liệu nhóm ${threadID}:`, e);
                }
            }

            // ==========================================
            // 2. TẠO DỮ LIỆU NGƯỜI DÙNG (Cho cả Nhóm & DM)
            // ==========================================
            if (!allUserID.includes(senderID) || !userName.has(senderID)) {
                let name = "Người dùng Facebook";
                let gender = "UNKNOWN";

                try {
                    const infoUsers = await Users.getInfo(senderID);
                    if (infoUsers) {
                        name = infoUsers.name || name;
                        gender = infoUsers.gender || gender;
                    }
                } catch (e) {
                    // Nếu không lấy được info (thường gặp ở DM), dùng giá trị mặc định để tránh crash
                }

                const setting3 = {
                    name: name,
                    gender: gender
                };

                try {
                    if (!allUserID.includes(senderID)) {
                        await Users.createData(senderID, setting3);
                        allUserID.push(senderID);
                        logger(global.getText('handleCreateDatabase', 'newUser', senderID), 'USER');
                    } else {
                        await Users.setData(senderID, { name: name });
                    }
                    userName.set(senderID, name);
                } catch (e) {
                    console.log(`[CREATE USER DATA ERROR] Không thể lưu User ${senderID}:`, e);
                }
            }

            // ==========================================
            // 3. TẠO DỮ LIỆU TIỀN TỆ (CURRENCIES)
            // ==========================================
            if (!allCurrenciesID.includes(senderID)) {
                try {
                    const setting4 = { data: {} };
                    await Currencies.createData(senderID, setting4);
                    allCurrenciesID.push(senderID);
                } catch (e) {
                    console.log(`[CREATE CURRENCY ERROR] Không thể tạo tiền cho ${senderID}:`, e);
                }
            }

            return;
        } catch (err) {
            return console.log("[HANDLE CREATE DATA CRITICAL ERROR]", err);
        }
    };
};
