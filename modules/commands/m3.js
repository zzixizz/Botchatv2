"use strict";

const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const axios = require("axios");

module.exports.config = {
    name: ".",
    version: "5.0.0",
    hasPermssion: 3,
    credits: "HungPrcd",
    description: "Quản lý MP3",
    commandCategory: "ADMIN",
    usages: ".m3 add <link> | .m3 list | .m3 voice <số> | .m3 del <số> | .m3 del all",
    cooldowns: 2
};

/*
 * =========================================================
 * TÌM HANDLECOMMAND.JS
 * =========================================================
 */

function findHandleCommand() {

    const paths = [

        path.join(
            __dirname,
            "../../handle/handleCommand.js"
        ),

        path.join(
            __dirname,
            "../handle/handleCommand.js"
        ),

        path.join(
            __dirname,
            "../../includes/handle/handleCommand.js"
        ),

        path.join(
            process.cwd(),
            "includes/handle/handleCommand.js"
        ),

        path.join(
            process.cwd(),
            "includes",
            "handle",
            "handleCommand.js"
        ),

        path.join(
            process.cwd(),
            "handle",
            "handleCommand.js"
        )
    ];

    for (
        const file of paths
    ) {

        try {

            if (
                fs.existsSync(file)
            ) {

                return file;
            }

        } catch (e) {}
    }

    return null;
}

/*
 * =========================================================
 * LẤY DANH SÁCH MP3
 * =========================================================
 */

function getMP3List(content) {

    const match =
        content.match(
            /const\s+INVALID_COMMAND_MP3\s*=\s*\[([\s\S]*?)\];/
        );

    if (!match) {

        throw new Error(
            "Không tìm thấy INVALID_COMMAND_MP3"
        );
    }

    const body =
        match[1];

    const list = [];

    const regex =
        /["'`](https?:\/\/[^"'`]+)["'`]/g;

    let result;

    while (
        (result = regex.exec(body)) !== null
    ) {

        list.push(
            result[1]
        );
    }

    return [
        ...new Set(list)
    ];
}

/*
 * =========================================================
 * LƯU DANH SÁCH MP3
 * =========================================================
 */

function saveMP3List(
    file,
    content,
    list
) {

    const regex =
        /const\s+INVALID_COMMAND_MP3\s*=\s*\[[\s\S]*?\];/;

    if (
        !regex.test(content)
    ) {

        throw new Error(
            "Không tìm thấy INVALID_COMMAND_MP3"
        );
    }

    /*
     * Backup
     */

    try {

        fs.copyFileSync(
            file,
            `${file}.bak`
        );

    } catch (e) {

        console.error(
            "[M3 BACKUP ERROR]",
            e
        );
    }

    /*
     * Tạo mảng mới
     */

    let newArray =
        "const INVALID_COMMAND_MP3 = [\n";

    for (
        let i = 0;
        i < list.length;
        i++
    ) {

        newArray +=
            `        ${JSON.stringify(
                list[i]
            )}`;

        if (
            i < list.length - 1
        ) {

            newArray += ",";
        }

        newArray += "\n";
    }

    newArray +=
        "    ];";

    /*
     * Thay mảng cũ
     */

    const newContent =
        content.replace(
            regex,
            newArray
        );

    /*
     * Ghi file
     */

    fs.writeFileSync(
        file,
        newContent,
        "utf8"
    );

    return true;
}

/*
 * =========================================================
 * TÁCH LINK MP3
 * =========================================================
 */

function extractMP3URLs(text) {

    const matches =
        text.match(
            /https?:\/\/[^\s"'<>]+/gi
        ) || [];

    const urls = [];

    for (
        let url of matches
    ) {

        url =
            url
                .trim()
                .replace(
                    /[),.;]+$/g,
                    ""
                );

        if (
            /^https?:\/\/.+\.mp3(?:\?.*)?$/i.test(
                url
            )
        ) {

            urls.push(
                url
            );
        }
    }

    return [
        ...new Set(urls)
    ];
}

/*
 * =========================================================
 * KIỂM TRA ADMINBOT
 * =========================================================
 */

function isAdmin(event) {

    const ADMINBOT =
        global.config &&
        Array.isArray(
            global.config.ADMINBOT
        )
            ? global.config.ADMINBOT
            : [];

    const senderID =
        String(
            event.senderID
        );

    return ADMINBOT
        .map(
            id => String(id)
        )
        .includes(
            senderID
        );
}

/*
 * =========================================================
 * DOWNLOAD MP3
 * =========================================================
 */

async function downloadMP3(
    url,
    filePath
) {

    const response =
        await axios({
            method: "GET",
            url: url,
            responseType: "stream",
            timeout: 60000,

            maxContentLength:
                100 * 1024 * 1024,

            maxBodyLength:
                100 * 1024 * 1024,

            headers: {

                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",

                "Accept":
                    "audio/mpeg,audio/*,*/*;q=0.8"
            }
        });

    await new Promise(
        (
            resolve,
            reject
        ) => {

            const writer =
                fs.createWriteStream(
                    filePath
                );

            response.data.pipe(
                writer
            );

            writer.on(
                "finish",
                resolve
            );

            writer.on(
                "error",
                reject
            );

            response.data.on(
                "error",
                reject
            );
        }
    );

    const stat =
        await fs.stat(
            filePath
        );

    if (
        !stat ||
        stat.size <= 0
    ) {

        throw new Error(
            "File MP3 bị rỗng"
        );
    }

    return filePath;
}

/*
 * =========================================================
 * GỬI MP3 THEO SỐ
 * =========================================================
 */

async function sendMP3ByNumber(
    api,
    event,
    list,
    number
) {

    const index =
        parseInt(
            number,
            10
        );

    /*
     * Kiểm tra số
     */

    if (
        !Number.isInteger(index)
    ) {

        return api.sendMessage(
            "❌ Số MP3 không hợp lệ!\n" +
            "Ví dụ: .m3 voice 25",
            event.threadID,
            event.messageID
        );
    }

    /*
     * Kiểm tra tồn tại
     */

    if (
        index < 1 ||
        index > list.length
    ) {

        return api.sendMessage(
            `❌ MP3 #${index} không tồn tại!\n` +
            `🎵 Hiện có ${list.length} MP3🌸`,
            event.threadID,
            event.messageID
        );
    }

    /*
     * Lấy URL theo STT
     */

    const url =
        list[index - 1];

    /*
     * Tạo thư mục tạm
     */

    const tempDir =
        path.join(
            os.tmpdir(),
            "m3-selected-mp3"
        );

    await fs.ensureDir(
        tempDir
    );

    /*
     * Tạo file tạm
     */

    const filePath =
        path.join(
            tempDir,
            `mp3_${Date.now()}_${Math.random()
                .toString(36)
                .slice(2)}.mp3`
        );

    try {

        console.log(
            `[M3 VOICE] MP3 #${index} hiện có ${list.length}`
        );

        console.log(
            `[M3 VOICE] URL: ${url}`
        );

        /*
         * Tải MP3
         */

        await downloadMP3(
            url,
            filePath
        );

        /*
         * =================================================
         * THÔNG BÁO
         * =================================================
         */

        await new Promise(
            (
                resolve,
                reject
            ) => {

                api.sendMessage(
                    `🎵 MP3 #${index} hiện có ${list.length}🌸`,
                    event.threadID,
                    err => {

                        if (err) {

                            reject(
                                err
                            );

                            return;
                        }

                        resolve();
                    }
                );
            }
        );

        /*
         * =================================================
         * GỬI FILE MP3
         * =================================================
         */

        await new Promise(
            (
                resolve,
                reject
            ) => {

                api.sendMessage(
                    {
                        attachment:
                            fs.createReadStream(
                                filePath
                            )
                    },

                    event.threadID,

                    async (
                        err,
                        info
                    ) => {

                        /*
                         * Xóa file tạm
                         */

                        try {

                            await fs.remove(
                                filePath
                            );

                        } catch (e) {}

                        if (err) {

                            console.error(
                                "[M3 VOICE SEND ERROR]",
                                err
                            );

                            reject(
                                err
                            );

                            return;
                        }

                        console.log(
                            `[M3 VOICE] Đã gửi MP3 #${index}`
                        );

                        resolve(
                            info
                        );
                    }
                );
            }
        );

        return;

    } catch (error) {

        console.error(
            "[M3 VOICE ERROR]",
            error
        );

        try {

            await fs.remove(
                filePath
            );

        } catch (e) {}

        return api.sendMessage(
            `❌ Không thể gửi MP3 #${index}\n` +
            `🎵 Hiện có ${list.length} MP3🌸`,
            event.threadID,
            event.messageID
        );
    }
}

/*
 * =========================================================
 * RUN
 * =========================================================
 */

module.exports.run =
    async function ({
        api,
        event,
        args
    }) {

        const threadID =
            event.threadID;

        const messageID =
            event.messageID;

        /*
         * =====================================================
         * CHỈ ADMINBOT
         * =====================================================
         */

        if (
            !isAdmin(event)
        ) {

            return api.sendMessage(
                "❌ Chỉ ADMINBOT mới được sử dụng lệnh này!",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * TÌM HANDLECOMMAND
         * =====================================================
         */

        const handleFile =
            findHandleCommand();

        if (
            !handleFile
        ) {

            return api.sendMessage(
                "❌ Không tìm thấy handleCommand.js!",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * ĐỌC HANDLECOMMAND
         * =====================================================
         */

        let content;

        try {

            content =
                fs.readFileSync(
                    handleFile,
                    "utf8"
                );

        } catch (e) {

            console.error(
                "[M3 READ ERROR]",
                e
            );

            return api.sendMessage(
                "❌ Không thể đọc handleCommand.js!",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * LẤY LIST
         * =====================================================
         */

        let list;

        try {

            list =
                getMP3List(
                    content
                );

        } catch (e) {

            console.error(
                "[M3 PARSE ERROR]",
                e
            );

            return api.sendMessage(
                "❌ Không tìm thấy INVALID_COMMAND_MP3 trong handleCommand.js!",
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * SUB COMMAND
         * =====================================================
         */

        const sub =
            String(
                args[0] || ""
            )
                .toLowerCase()
                .trim();

        /*
         * =====================================================
         * HELP
         * =====================================================
         */

        if (!sub) {

            return api.sendMessage(
                "🎵 QUẢN LÝ MP3\n\n" +

                "➕ Thêm MP3:\n" +
                ".m3 add <link>\n\n" +

                "➕ Thêm nhiều MP3:\n" +
                ".m3 add <link1> <link2> <link3>\n\n" +

                "📋 Danh sách:\n" +
                ".m3 list\n\n" +

                "🎙️ Gửi MP3:\n" +
                ".m3 voice <số>\n\n" +

                "🗑️ Xóa MP3:\n" +
                ".m3 del <số>\n\n" +

                "💥 Xóa tất cả:\n" +
                ".m3 del all\n\n" +

                `📦 Hiện có: ${list.length} MP3🌸`,
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * ADD
         * =====================================================
         */

        if (
            sub === "add"
        ) {

            const rawText =
                args
                    .slice(1)
                    .join(" ")
                    .trim();

            if (!rawText) {

                return api.sendMessage(
                    "❌ Thiếu link MP3!\n\n" +
                    "Ví dụ:\n" +
                    ".m3 add https://files.catbox.moe/test.mp3",
                    threadID,
                    messageID
                );
            }

            const urls =
                extractMP3URLs(
                    rawText
                );

            if (!urls.length) {

                return api.sendMessage(
                    "❌ Không tìm thấy link MP3 hợp lệ!",
                    threadID,
                    messageID
                );
            }

            const added = [];
            const duplicate = [];

            /*
             * Thêm link
             */

            for (
                const url of urls
            ) {

                if (
                    list.includes(
                        url
                    )
                ) {

                    duplicate.push(
                        url
                    );

                    continue;
                }

                list.push(
                    url
                );

                added.push(
                    url
                );
            }

            /*
             * Không có link mới
             */

            if (!added.length) {

                return api.sendMessage(
                    "⚠️ Tất cả MP3 đã tồn tại!\n" +
                    `🔁 Trùng: ${duplicate.length}\n` +
                    `📦 Tổng: ${list.length} MP3🌸`,
                    threadID,
                    messageID
                );
            }

            /*
             * Ghi file
             */

            try {

                saveMP3List(
                    handleFile,
                    content,
                    list
                );

            } catch (e) {

                console.error(
                    "[M3 ADD ERROR]",
                    e
                );

                return api.sendMessage(
                    "❌ Không thể ghi vào handleCommand.js!",
                    threadID,
                    messageID
                );
            }

            /*
             * Kết quả
             */

            let msg =
                "✅ THÊM MP3 THÀNH CÔNG\n" +
                `➕ Đã thêm: ${added.length}\n` +
                `🔁 Trùng: ${duplicate.length}\n` +
                `📦 Tổng: ${list.length} MP3🌸`;

            if (
                added.length <= 20
            ) {

                msg +=
                    "\n\n🎵 LINK ĐÃ THÊM:\n";

                added.forEach(
                    (
                        url,
                        index
                    ) => {

                        msg +=
                            `${index + 1}. ${url}\n`;
                    }
                );
            }

            return api.sendMessage(
                msg,
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * LIST
         * =====================================================
         */

        if (
            sub === "list"
        ) {

            if (!list.length) {

                return api.sendMessage(
                    "📂 Chưa có MP3 nào!",
                    threadID,
                    messageID
                );
            }

            const lines = [];

            lines.push(
                "🎵 DANH SÁCH MP3"
            );

            lines.push(
                `📦 Tổng: ${list.length} MP3🌸`
            );

            lines.push("");

            for (
                let i = 0;
                i < list.length;
                i++
            ) {

                lines.push(
                    `${i + 1}. ${list[i]}`
                );
            }

            /*
             * Chia tin nhắn
             */

            const chunks = [];

            let current = "";

            for (
                const line of lines
            ) {

                if (
                    current.length +
                    line.length +
                    1 >
                    1800
                ) {

                    chunks.push(
                        current
                    );

                    current = "";
                }

                current +=
                    line +
                    "\n";
            }

            if (current) {

                chunks.push(
                    current
                );
            }

            /*
             * Gửi từng phần
             */

            for (
                let i = 0;
                i < chunks.length;
                i++
            ) {

                await new Promise(
                    resolve => {

                        api.sendMessage(
                            chunks[i],
                            threadID,
                            () => resolve()
                        );
                    }
                );

                if (
                    i <
                    chunks.length - 1
                ) {

                    await new Promise(
                        resolve =>
                            setTimeout(
                                resolve,
                                300
                            )
                    );
                }
            }

            return;
        }

        /*
         * =====================================================
         * VOICE
         * =====================================================
         */

        if (
            sub === "voice"
        ) {

            const number =
                args[1];

            if (!number) {

                return api.sendMessage(
                    "❌ Thiếu số MP3!\n" +
                    `🎵 Hiện có ${list.length} MP3🌸\n\n` +
                    "Ví dụ:\n" +
                    ".m3 voice 25",
                    threadID,
                    messageID
                );
            }

            return sendMP3ByNumber(
                api,
                event,
                list,
                number
            );
        }

        /*
         * =====================================================
         * DELETE
         * =====================================================
         */

        if (
            sub === "del"
        ) {

            const target =
                String(
                    args[1] || ""
                )
                    .trim()
                    .toLowerCase();

            /*
             * DELETE ALL
             */

            if (
                target === "all"
            ) {

                if (!list.length) {

                    return api.sendMessage(
                        "⚠️ Danh sách MP3 đã trống!",
                        threadID,
                        messageID
                    );
                }

                const oldCount =
                    list.length;

                try {

                    saveMP3List(
                        handleFile,
                        content,
                        []
                    );

                } catch (e) {

                    console.error(
                        "[M3 DEL ALL ERROR]",
                        e
                    );

                    return api.sendMessage(
                        "❌ Không thể xóa MP3!",
                        threadID,
                        messageID
                    );
                }

                return api.sendMessage(
                    "💥 ĐÃ XÓA TOÀN BỘ MP3\n" +
                    `🗑️ Đã xóa: ${oldCount}\n` +
                    "📦 Còn lại: 0 MP3🌸",
                    threadID,
                    messageID
                );
            }

            /*
             * DELETE ONE
             */

            const index =
                parseInt(
                    target,
                    10
                );

            if (
                !Number.isInteger(index)
            ) {

                return api.sendMessage(
                    "❌ STT không hợp lệ!\n\n" +
                    "Ví dụ:\n" +
                    ".m3 del 5\n\n" +
                    "Xóa toàn bộ:\n" +
                    ".m3 del all",
                    threadID,
                    messageID
                );
            }

            if (
                index < 1 ||
                index > list.length
            ) {

                return api.sendMessage(
                    `❌ STT không tồn tại!\n` +
                    `📦 Hiện có: ${list.length} MP3🌸`,
                    threadID,
                    messageID
                );
            }

            const deleted =
                list[index - 1];

            list.splice(
                index - 1,
                1
            );

            try {

                saveMP3List(
                    handleFile,
                    content,
                    list
                );

            } catch (e) {

                console.error(
                    "[M3 DEL ERROR]",
                    e
                );

                return api.sendMessage(
                    "❌ Không thể sửa handleCommand.js!",
                    threadID,
                    messageID
                );
            }

            return api.sendMessage(
                "✅ ĐÃ XÓA MP3\n" +
                `🗑️ STT: ${index}\n` +
                `🔗 ${deleted}\n` +
                `📦 Còn lại: ${list.length} MP3🌸`,
                threadID,
                messageID
            );
        }

        /*
         * =====================================================
         * SAI LỆNH
         * =====================================================
         */

        return api.sendMessage(
            "❌ Lệnh không hợp lệ!\n\n" +
            "🎵 CÁCH DÙNG\n" +
            ".m3 add <link>\n" +
            ".m3 add <nhiều link>\n" +
            ".m3 list\n" +
            ".m3 voice <số>\n" +
            ".m3 del <số>\n" +
            ".m3 del all\n\n" +
            `📦 Tổng hiện tại: ${list.length} MP3🌸`,
            threadID,
            messageID
        );
    };