"use strict";

const {
    readdirSync,
    statSync,
    unlinkSync,
    createReadStream
} = require("fs-extra");

const path = require("path");

module.exports.config = {
    name: "file",
    version: "2.0.0",
    hasPermssion: 3,
    credits: "DC-Nam + ChatGPT",
    description: "Quản lý file trong thư mục commands",
    commandCategory: "ADMIN",
    usages: ".file",
    cooldowns: 0
};

// =========================================================
// CONFIG
// =========================================================

const COMMANDS_DIR =
    path.join(
        process.cwd(),
        "modules",
        "commands"
    );

// =========================================================
// FORMAT SIZE
// =========================================================

function convertBytes(bytes) {

    if (!bytes || bytes <= 0) {
        return "0 Bytes";
    }

    const sizes = [
        "Bytes",
        "KB",
        "MB",
        "GB",
        "TB"
    ];

    const i =
        Math.floor(
            Math.log(bytes) /
            Math.log(1024)
        );

    return (
        Math.round(
            (bytes /
                Math.pow(1024, i)) *
            100
        ) / 100 +
        " " +
        sizes[i]
    );
}

// =========================================================
// GET COMMAND FILES
// =========================================================

function getCommandFiles() {

    if (!statSync(COMMANDS_DIR).isDirectory()) {
        throw new Error(
            "Không tìm thấy thư mục commands."
        );
    }

    return readdirSync(COMMANDS_DIR)
        .filter(file =>
            file.endsWith(".js")
        )
        .map(file => {

            const dest =
                path.join(
                    COMMANDS_DIR,
                    file
                );

            const info =
                statSync(dest);

            return {
                name: file,
                dest,
                info
            };
        })
        .sort((a, b) =>
            a.name.localeCompare(
                b.name,
                "vi"
            )
        );
}

// =========================================================
// SHOW COMMAND FILES
// =========================================================

function showFiles(
    api,
    event
) {

    try {

        const files =
            getCommandFiles();

        if (!files.length) {

            return api.sendMessage(
                "🌸 COMMAND FILE\n" +
                "━━━━━━━━━━━━━━\n" +
                "📂 Không có file .js nào.",
                event.threadID,
                event.messageID
            );
        }

        let message =
            "🌸 COMMAND FILE\n" +
            "━━━━━━━━━━━━━━\n";

        let totalSize = 0;

        files.forEach(
            (file, index) => {

                const size =
                    file.info.size;

                totalSize += size;

                message +=
                    `${index + 1}. 📄 ${file.name}` +
                    ` (${convertBytes(size)})\n`;
            }
        );

        message +=
            "━━━━━━━━━━━━━━\n" +
            `📦 Tổng: ${files.length} file\n` +
            `💾 Dung lượng: ${convertBytes(totalSize)}\n\n` +
            "👉 Reply số để xóa\n" +
            "👉 del 1 2 3: xóa nhiều\n" +
            "👉 view 1: xem file";

        api.sendMessage(
            message,
            event.threadID,
            (err, info) => {

                if (err) {
                    return console.error(
                        "[FILE]",
                        err
                    );
                }

                if (
                    !global.client
                ) {
                    return;
                }

                if (
                    !Array.isArray(
                        global.client.handleReply
                    )
                ) {

                    global.client.handleReply = [];
                }

                global.client.handleReply.push({

                    name: "file",

                    messageID:
                        info.messageID,

                    author:
                        event.senderID,

                    threadID:
                        event.threadID,

                    type:
                        "command_files",

                    data:
                        files,

                    timestamp:
                        Date.now()
                });

            },
            event.messageID
        );

    } catch (error) {

        console.error(
            "[FILE SHOW]",
            error
        );

        return api.sendMessage(
            "❌ Không thể đọc thư mục commands.\n\n" +
            "📌 " +
            error.message,
            event.threadID,
            event.messageID
        );
    }
}

// =========================================================
// RUN
// =========================================================

module.exports.run =
function ({
    api,
    event
}) {

    return showFiles(
        api,
        event
    );
};

// =========================================================
// HANDLE REPLY
// =========================================================

module.exports.handleReply =
function ({
    api,
    event,
    handleReply
}) {

    if (
        !handleReply ||
        handleReply.type !==
        "command_files"
    ) {
        return;
    }

    // -----------------------------------------------------
    // Chỉ người mở menu mới được thao tác
    // -----------------------------------------------------

    if (
        String(event.senderID) !==
        String(handleReply.author)
    ) {
        return;
    }

    // -----------------------------------------------------
    // Đúng nhóm
    // -----------------------------------------------------

    if (
        handleReply.threadID &&
        String(event.threadID) !==
        String(handleReply.threadID)
    ) {
        return;
    }

    // -----------------------------------------------------
    // Hết hạn sau 2 phút
    // -----------------------------------------------------

    if (
        handleReply.timestamp &&
        Date.now() -
        handleReply.timestamp >
        120000
    ) {

        return api.sendMessage(
            "⏳ Danh sách file đã hết hạn.\n" +
            "🌸 Hãy dùng lại .file",
            event.threadID,
            event.messageID
        );
    }

    const text =
        String(
            event.body || ""
        ).trim()
        .toLowerCase();

    if (!text) {
        return;
    }

    // =====================================================
    // LẤY DANH SÁCH FILE
    // =====================================================

    const files =
        handleReply.data || [];

    if (!files.length) {

        return api.sendMessage(
            "❌ Danh sách file trống.",
            event.threadID,
            event.messageID
        );
    }

    // =====================================================
    // REPLY CHỈ MỘT SỐ
    // =====================================================

    if (/^\d+$/.test(text)) {

        const index =
            parseInt(
                text,
                10
            ) - 1;

        if (
            index < 0 ||
            index >= files.length
        ) {

            return api.sendMessage(
                "⚠️ Số không hợp lệ.\n" +
                `👉 Chọn từ 1-${files.length}`,
                event.threadID,
                event.messageID
            );
        }

        return deleteFile(
            api,
            event,
            files[index]
        );
    }

    // =====================================================
    // DEL 1 2 3
    // =====================================================

    if (
        text.startsWith("del ")
    ) {

        const numbers =
            text
                .split(/\s+/)
                .slice(1)
                .map(
                    x =>
                        parseInt(
                            x,
                            10
                        ) - 1
                )
                .filter(
                    x =>
                        Number.isInteger(x) &&
                        x >= 0 &&
                        x < files.length
                );

        if (!numbers.length) {

            return api.sendMessage(
                "⚠️ Không có số file hợp lệ.",
                event.threadID,
                event.messageID
            );
        }

        const unique =
            [
                ...new Set(numbers)
            ];

        let deleted = [];
        let failed = [];

        unique.forEach(
            index => {

                try {

                    const file =
                        files[index];

                    if (
                        !file ||
                        !file.dest
                    ) {
                        return;
                    }

                    if (
                        !file.dest.startsWith(
                            COMMANDS_DIR
                        )
                    ) {
                        return;
                    }

                    if (
                        path.extname(
                            file.dest
                        ) !== ".js"
                    ) {
                        return;
                    }

                    if (
                        path.basename(
                            file.dest
                        ) === "file.js"
                    ) {

                        failed.push(
                            file.name +
                            " (không được xóa)"
                        );

                        return;
                    }

                    if (
                        statSync(
                            file.dest
                        ).isFile()
                    ) {

                        unlinkSync(
                            file.dest
                        );

                        deleted.push(
                            file.name
                        );
                    }

                } catch (error) {

                    failed.push(
                        files[index]?.name ||
                        String(index + 1)
                    );
                }
            }
        );

        let message =
            "🌸 XÓA FILE\n" +
            "━━━━━━━━━━━━━━\n";

        if (deleted.length) {

            message +=
                "✅ Đã xóa:\n" +
                deleted
                    .map(
                        name =>
                            "• " + name
                    )
                    .join("\n") +
                "\n";
        }

        if (failed.length) {

            message +=
                "\n❌ Không thể xóa:\n" +
                failed
                    .map(
                        name =>
                            "• " + name
                    )
                    .join("\n");
        }

        message +=
            "\n🌸 Dùng .file để cập nhật danh sách.";

        return api.sendMessage(
            message,
            event.threadID,
            event.messageID
        );
    }

    // =====================================================
    // VIEW
    // =====================================================

    if (
        text.startsWith("view ")
    ) {

        const index =
            parseInt(
                text.split(/\s+/)[1],
                10
            ) - 1;

        if (
            index < 0 ||
            index >= files.length
        ) {

            return api.sendMessage(
                "⚠️ Số file không hợp lệ.",
                event.threadID,
                event.messageID
            );
        }

        const file =
            files[index];

        if (
            !file ||
            !file.dest
        ) {
            return;
        }

        if (
            !fsExists(
                file.dest
            )
        ) {

            return api.sendMessage(
                "❌ File không còn tồn tại.",
                event.threadID,
                event.messageID
            );
        }

        return api.sendMessage(
            {
                attachment:
                    createReadStream(
                        file.dest
                    )
            },
            event.threadID,
            event.messageID
        );
    }

    // =====================================================
    // HELP
    // =====================================================

    return api.sendMessage(
        "🌸 FILE\n" +
        "━━━━━━━━━━━━━━\n" +
        "👉 Reply `1` để xóa file số 1\n" +
        "👉 Reply `del 1 2 3` để xóa nhiều\n" +
        "👉 Reply `view 1` để xem file",
        event.threadID,
        event.messageID
    );
};

// =========================================================
// DELETE ONE FILE
// =========================================================

function deleteFile(
    api,
    event,
    file
) {

    if (
        !file ||
        !file.dest
    ) {

        return api.sendMessage(
            "❌ File không hợp lệ.",
            event.threadID,
            event.messageID
        );
    }

    try {

        // Không cho xóa file file.js
        if (
            path.basename(
                file.dest
            ) === "file.js"
        ) {

            return api.sendMessage(
                "🌸 Không thể tự xóa file.js.",
                event.threadID,
                event.messageID
            );
        }

        // Chỉ cho xóa trong commands
        if (
            !file.dest.startsWith(
                COMMANDS_DIR
            )
        ) {

            return api.sendMessage(
                "❌ File không nằm trong thư mục commands.",
                event.threadID,
                event.messageID
            );
        }

        if (
            !file.dest.endsWith(".js")
        ) {

            return api.sendMessage(
                "❌ Chỉ được xóa file .js.",
                event.threadID,
                event.messageID
            );
        }

        if (
            !fsExists(
                file.dest
            )
        ) {

            return api.sendMessage(
                "❌ File không còn tồn tại.",
                event.threadID,
                event.messageID
            );
        }

        unlinkSync(
            file.dest
        );

        // Xóa command khỏi RAM
        if (
            global.client &&
            global.client.commands
        ) {

            global.client.commands.delete(
                path.basename(
                    file.name,
                    ".js"
                )
            );
        }

        return api.sendMessage(
            "🌸 XÓA FILE\n" +
            "━━━━━━━━━━━━━━\n" +
            "✅ Đã xóa:\n" +
            "📄 " +
            file.name +
            "\n\n" +
            "🌸 Dùng .file để cập nhật danh sách.",
            event.threadID,
            event.messageID
        );

    } catch (error) {

        console.error(
            "[FILE DELETE]",
            error
        );

        return api.sendMessage(
            "❌ Không thể xóa file.\n\n" +
            "📌 " +
            error.message,
            event.threadID,
            event.messageID
        );
    }
}

// =========================================================
// CHECK FILE
// =========================================================

function fsExists(file) {

    try {

        statSync(file);

        return true;

    } catch (e) {

        return false;
    }
}

// =========================================================
// AUTO CLEAN HANDLE REPLY
// =========================================================

setInterval(
    () => {

        if (
            !global.client ||
            !Array.isArray(
                global.client.handleReply
            )
        ) {
            return;
        }

        const now =
            Date.now();

        global.client.handleReply =
            global.client.handleReply.filter(
                item => {

                    if (
                        !item ||
                        item.name !== "file"
                    ) {
                        return true;
                    }

                    if (
                        !item.timestamp
                    ) {
                        return true;
                    }

                    return (
                        now -
                        item.timestamp <
                        120000
                    );
                }
            );

    },
    30000
);