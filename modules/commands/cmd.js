"use strict";

module.exports.config = {
    name: "cmd",
    version: "2.0.0",
    hasPermssion: 3,
    credits: "Mirai Team",
    description: "Quản lý module của bot",
    commandCategory: "ADMIN",
    usages: "[load/unload/loadAll/unloadAll/count/info] [tên module]",
    cooldowns: 3,

    dependencies: {
        "fs-extra": ""
    }
};

// =========================================================
// LOAD MODULE
// =========================================================

function loadCommand({
    moduleList,
    threadID,
    messageID,
    api
}) {

    const fs = global.nodemodule["fs-extra"];

    const {
        configPath,
        mainPath
    } = global.client;

    const logger =
        require(mainPath + "/utils/log");

    let errorList = [];

    // -----------------------------------------------------
    // Đảm bảo config
    // -----------------------------------------------------

    delete require.cache[
        require.resolve(configPath)
    ];

    let configValue =
        require(configPath);

    if (!Array.isArray(configValue.commandDisabled)) {
        configValue.commandDisabled = [];
    }

    if (!Array.isArray(global.config.commandDisabled)) {
        global.config.commandDisabled = [];
    }

    // -----------------------------------------------------
    // Load từng module
    // -----------------------------------------------------

    for (const nameModule of moduleList) {

        try {

            const filePath =
                __dirname +
                "/" +
                nameModule +
                ".js";

            if (!fs.existsSync(filePath)) {
                throw new Error(
                    "Không tìm thấy file module"
                );
            }

            // Xóa cache
            delete require.cache[
                require.resolve(filePath)
            ];

            // Require module
            const command =
                require(filePath);

            // Kiểm tra format
            if (
                !command ||
                !command.config ||
                !command.run ||
                !command.config.name ||
                !command.config.commandCategory
            ) {

                throw new Error(
                    "Module không đúng định dạng"
                );
            }

            // -------------------------------------------------
            // Xóa command cũ
            // -------------------------------------------------

            global.client.commands.delete(
                command.config.name
            );

            // -------------------------------------------------
            // Xóa event cũ
            // -------------------------------------------------

            if (
                Array.isArray(
                    global.client.eventRegistered
                )
            ) {

                global.client.eventRegistered =
                    global.client.eventRegistered.filter(
                        name =>
                            name !==
                            command.config.name
                    );
            }

            // -------------------------------------------------
            // Dependency
            // -------------------------------------------------

            if (
                command.config.dependencies &&
                typeof command.config.dependencies === "object"
            ) {

                for (
                    const packageName
                    of Object.keys(
                        command.config.dependencies
                    )
                ) {

                    try {

                        global.nodemodule[
                            packageName
                        ] = require(
                            packageName
                        );

                    } catch (error) {

                        throw new Error(
                            "Thiếu package: " +
                            packageName
                        );
                    }
                }
            }

            // -------------------------------------------------
            // Env config
            // -------------------------------------------------

            if (
                command.config.envConfig &&
                typeof command.config.envConfig === "object"
            ) {

                if (
                    !global.configModule
                ) {
                    global.configModule = {};
                }

                if (
                    !global.configModule[
                        command.config.name
                    ]
                ) {
                    global.configModule[
                        command.config.name
                    ] = {};
                }

                if (
                    !configValue[
                        command.config.name
                    ]
                ) {
                    configValue[
                        command.config.name
                    ] = {};
                }

                for (
                    const [
                        key,
                        value
                    ]
                    of Object.entries(
                        command.config.envConfig
                    )
                ) {

                    if (
                        configValue[
                            command.config.name
                        ][key] !== undefined
                    ) {

                        global.configModule[
                            command.config.name
                        ][key] =
                            configValue[
                                command.config.name
                            ][key];

                    } else {

                        global.configModule[
                            command.config.name
                        ][key] =
                            value || "";

                        configValue[
                            command.config.name
                        ][key] =
                            value || "";
                    }
                }
            }

            // -------------------------------------------------
            // onLoad
            // -------------------------------------------------

            if (
                typeof command.onLoad ===
                "function"
            ) {

                try {

                    command.onLoad({
                        configValue
                    });

                } catch (error) {

                    throw new Error(
                        "onLoad lỗi: " +
                        error.message
                    );
                }
            }

            // -------------------------------------------------
            // Event
            // -------------------------------------------------

            if (
                typeof command.handleEvent ===
                "function"
            ) {

                if (
                    !Array.isArray(
                        global.client.eventRegistered
                    )
                ) {
                    global.client.eventRegistered = [];
                }

                if (
                    !global.client.eventRegistered.includes(
                        command.config.name
                    )
                ) {

                    global.client.eventRegistered.push(
                        command.config.name
                    );
                }
            }

            // -------------------------------------------------
            // Xóa khỏi commandDisabled
            // -------------------------------------------------

            const disabledFile =
                nameModule + ".js";

            configValue.commandDisabled =
                configValue.commandDisabled.filter(
                    x =>
                        x !== disabledFile
                );

            global.config.commandDisabled =
                global.config.commandDisabled.filter(
                    x =>
                        x !== disabledFile
                );

            // -------------------------------------------------
            // Đăng ký command
            // -------------------------------------------------

            global.client.commands.set(
                command.config.name,
                command
            );

            logger.loader(
                "Loaded command " +
                command.config.name +
                "!"
            );

        } catch (error) {

            errorList.push(
                "❌ " +
                nameModule +
                ": " +
                error.message
            );

            console.error(
                "[CMD LOAD]",
                nameModule,
                error
            );
        }
    }

    // -----------------------------------------------------
    // Lưu config
    // -----------------------------------------------------

    try {

        fs.writeFileSync(
            configPath,
            JSON.stringify(
                configValue,
                null,
                4
            ),
            "utf8"
        );

    } catch (error) {

        console.error(
            "[CMD CONFIG]",
            error
        );
    }

    // -----------------------------------------------------
    // PREVIEW
    // -----------------------------------------------------

    if (errorList.length > 0) {

        return api.sendMessage(
            "🌸 LOAD\n" +
            "━━━━━━━━━━━━━━\n" +
            "❌ Có " +
            errorList.length +
            " lệnh lỗi\n\n" +
            errorList.join("\n"),
            threadID,
            messageID
        );
    }

    return api.sendMessage(
        "🌸 LOAD\n" +
        "━━━━━━━━━━━━━━\n" +
        "✅ Đã tải " +
        moduleList.length +
        " lệnh thành công!",
        threadID,
        messageID
    );
}

// =========================================================
// UNLOAD MODULE
// =========================================================

function unloadCommand({
    moduleList,
    threadID,
    messageID,
    api
}) {

    const fs =
        global.nodemodule["fs-extra"];

    const {
        configPath,
        mainPath
    } = global.client;

    const logger =
        require(mainPath + "/utils/log").loader;

    delete require.cache[
        require.resolve(configPath)
    ];

    const configValue =
        require(configPath);

    if (
        !Array.isArray(
            configValue.commandDisabled
        )
    ) {

        configValue.commandDisabled = [];
    }

    if (
        !Array.isArray(
            global.config.commandDisabled
        )
    ) {

        global.config.commandDisabled = [];
    }

    let unloaded = [];
    let failed = [];

    for (
        const nameModule
        of moduleList
    ) {

        try {

            const command =
                global.client.commands.get(
                    nameModule
                );

            // Xóa command
            global.client.commands.delete(
                nameModule
            );

            // Xóa event
            if (
                Array.isArray(
                    global.client.eventRegistered
                )
            ) {

                global.client.eventRegistered =
                    global.client.eventRegistered.filter(
                        item =>
                            item !== nameModule
                    );
            }

            const fileName =
                nameModule + ".js";

            // Thêm disabled
            if (
                !configValue.commandDisabled.includes(
                    fileName
                )
            ) {

                configValue.commandDisabled.push(
                    fileName
                );
            }

            if (
                !global.config.commandDisabled.includes(
                    fileName
                )
            ) {

                global.config.commandDisabled.push(
                    fileName
                );
            }

            unloaded.push(
                nameModule
            );

            logger(
                "Unloaded command " +
                nameModule +
                "!"
            );

        } catch (error) {

            failed.push(
                "❌ " +
                nameModule +
                ": " +
                error.message
            );
        }
    }

    // Lưu config
    try {

        fs.writeFileSync(
            configPath,
            JSON.stringify(
                configValue,
                null,
                4
            ),
            "utf8"
        );

    } catch (error) {

        console.error(
            "[CMD UNLOAD CONFIG]",
            error
        );
    }

    // -----------------------------------------------------
    // PREVIEW
    // -----------------------------------------------------

    if (failed.length > 0) {

        return api.sendMessage(
            "🌸 UNLOAD\n" +
            "━━━━━━━━━━━━━━\n" +
            "✅ Đã tắt " +
            unloaded.length +
            " lệnh\n" +
            "❌ Lỗi " +
            failed.length +
            " lệnh\n\n" +
            failed.join("\n"),
            threadID,
            messageID
        );
    }

    return api.sendMessage(
        "🌸 UNLOAD\n" +
        "━━━━━━━━━━━━━━\n" +
        "✅ Đã tắt " +
        unloaded.length +
        " lệnh!",
        threadID,
        messageID
    );
}

// =========================================================
// RUN
// =========================================================

module.exports.run =
function ({
    event,
    args,
    api
}) {

    // -----------------------------------------------------
    // CHECK ADMIN
    // -----------------------------------------------------

    if (
        !global.config ||
        !Array.isArray(
            global.config.ADMINBOT
        ) ||
        !global.config.ADMINBOT.includes(
            String(event.senderID)
        )
    ) {

        return api.sendMessage(
            "🌸 Bạn không có quyền sử dụng lệnh này.",
            event.threadID,
            event.messageID
        );
    }

    const {
        threadID,
        messageID
    } = event;

    const action =
        String(
            args[0] || ""
        ).toLowerCase();

    let moduleList =
        args
            .slice(1)
            .filter(Boolean);

    // =====================================================
    // COUNT
    // =====================================================

    if (action === "count") {

        return api.sendMessage(
            "🌸 COMMAND\n" +
            "━━━━━━━━━━━━━━\n" +
            "📦 Tổng số lệnh: " +
            global.client.commands.size,
            threadID,
            messageID
        );
    }

    // =====================================================
    // LOAD
    // =====================================================

    if (action === "load") {

        if (
            moduleList.length === 0
        ) {

            return api.sendMessage(
                "🌸 Vui lòng nhập tên lệnh.\n\n" +
                "Ví dụ:\n" +
                ".cmd load sing",
                threadID,
                messageID
            );
        }

        return loadCommand({
            moduleList,
            threadID,
            messageID,
            api
        });
    }

    // =====================================================
    // UNLOAD
    // =====================================================

    if (action === "unload") {

        if (
            moduleList.length === 0
        ) {

            return api.sendMessage(
                "🌸 Vui lòng nhập tên lệnh.\n\n" +
                "Ví dụ:\n" +
                ".cmd unload sing",
                threadID,
                messageID
            );
        }

        return unloadCommand({
            moduleList,
            threadID,
            messageID,
            api
        });
    }

    // =====================================================
    // LOAD ALL
    // =====================================================

    if (action === "loadall") {

        const fs =
            global.nodemodule["fs-extra"];

        moduleList =
            fs.readdirSync(
                __dirname
            )
            .filter(
                file =>
                    file.endsWith(".js") &&
                    !file.includes("example") &&
                    file !== "cmd.js"
            )
            .map(
                file =>
                    file.replace(
                        /\.js$/,
                        ""
                    )
            );

        if (
            moduleList.length === 0
        ) {

            return api.sendMessage(
                "🌸 Không tìm thấy module.",
                threadID,
                messageID
            );
        }

        return loadCommand({
            moduleList,
            threadID,
            messageID,
            api
        });
    }

    // =====================================================
    // UNLOAD ALL
    // =====================================================

    if (action === "unloadall") {

        const fs =
            global.nodemodule["fs-extra"];

        moduleList =
            fs.readdirSync(
                __dirname
            )
            .filter(
                file =>
                    file.endsWith(".js") &&
                    !file.includes("example") &&
                    file !== "cmd.js" &&
                    file !== "command.js"
            )
            .map(
                file =>
                    file.replace(
                        /\.js$/,
                        ""
                    )
            );

        if (
            moduleList.length === 0
        ) {

            return api.sendMessage(
                "🌸 Không có module để tắt.",
                threadID,
                messageID
            );
        }

        return unloadCommand({
            moduleList,
            threadID,
            messageID,
            api
        });
    }

    // =====================================================
    // INFO
    // =====================================================

    if (action === "info") {

        const name =
            moduleList.join(" ");

        const command =
            global.client.commands.get(
                name
            );

        if (!command) {

            return api.sendMessage(
                "🌸 Không tìm thấy lệnh: " +
                name,
                threadID,
                messageID
            );
        }

        const config =
            command.config || {};

        let permission =
            "Người dùng";

        if (
            Number(config.hasPermssion) === 1
        ) {

            permission =
                "Quản trị viên";

        } else if (
            Number(config.hasPermssion) === 2 ||
            Number(config.hasPermssion) === 3
        ) {

            permission =
                "Người vận hành bot";
        }

        const dependencies =
            config.dependencies
                ? Object.keys(
                    config.dependencies
                ).join(", ")
                : "Không có";

        return api.sendMessage(
            "🌸 THÔNG TIN LỆNH\n" +
            "━━━━━━━━━━━━━━\n" +
            "📌 Tên: " +
            (config.name || name) +
            "\n" +
            "📦 Phiên bản: " +
            (config.version || "N/A") +
            "\n" +
            "👤 Tác giả: " +
            (config.credits || "N/A") +
            "\n" +
            "🔐 Quyền: " +
            permission +
            "\n" +
            "⏱️ Cooldown: " +
            (config.cooldowns || 0) +
            " giây\n" +
            "📚 Package: " +
            dependencies,
            threadID,
            messageID
        );
    }

    // =====================================================
    // HELP
    // =====================================================

    return api.sendMessage(
        "🌸 CMD\n" +
        "━━━━━━━━━━━━━━\n" +
        "📥 .cmd load <tên>\n" +
        "📤 .cmd unload <tên>\n" +
        "🔄 .cmd loadAll\n" +
        "⛔ .cmd unloadAll\n" +
        "📦 .cmd count\n" +
        "ℹ️ .cmd info <tên>",
        threadID,
        messageID
    );
};