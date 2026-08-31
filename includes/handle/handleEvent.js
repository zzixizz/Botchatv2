"use strict";

module.exports = function ({
    api,
    models,
    Users,
    Threads,
    Currencies
}) {

    const logger = require("../../utils/log.js");
    const moment = require("moment-timezone");

    return async function ({ event }) {

        if (!event || typeof event !== "object") {
            return;
        }

        const timeStart = Date.now();

        const time = moment
            .tz("Asia/Ho_Chi_Minh")
            .format("HH:mm:ss DD/MM/YYYY");

        /* =====================================================
         * DATA
         * ===================================================== */

        const {
            userBanned,
            threadBanned
        } = global.data || {};

        const {
            events
        } = global.client || {};

        const {
            allowInbox = true,
            DeveloperMode = false
        } = global.config || {};

        if (!events) {
            return;
        }

        /* =====================================================
         * ID
         * ===================================================== */

        const senderID =
            event.senderID
                ? String(event.senderID)
                : "";

        const threadID =
            event.threadID
                ? String(event.threadID)
                : "";

        /* =====================================================
         * BAN CHECK
         * ===================================================== */

        if (
            userBanned &&
            userBanned.has(senderID)
        ) {
            return;
        }

        if (
            threadBanned &&
            threadBanned.has(threadID)
        ) {
            return;
        }

        /*
         * Chặn inbox nếu config allowInbox = false
         */
        if (
            allowInbox === false &&
            senderID === threadID
        ) {
            return;
        }

        /* =====================================================
         * CHỈ XỬ LÝ EVENT THẬT
         * ===================================================== */

        /*
         * Không xử lý message thường ở đây.
         *
         * message:
         * message_reply:
         * message_unsend:
         *
         * đã được xử lý bởi handleCommand,
         * handleReply và handleCommandEvent.
         */

        if (
            event.type === "message" ||
            event.type === "message_reply" ||
            event.type === "message_unsend"
        ) {
            return;
        }

        /* =====================================================
         * EVENT TYPE
         * ===================================================== */

        const logMessageType =
            event.logMessageType;

        if (!logMessageType) {
            return;
        }

        /* =====================================================
         * RUN EVENTS
         * ===================================================== */

        for (
            const [key, eventModule] of events.entries()
        ) {

            try {

                if (
                    !eventModule ||
                    !eventModule.config ||
                    !eventModule.run
                ) {
                    continue;
                }

                const eventTypes =
                    eventModule.config.eventType;

                if (
                    !Array.isArray(eventTypes)
                ) {
                    continue;
                }

                if (
                    !eventTypes.includes(
                        logMessageType
                    )
                ) {
                    continue;
                }

                /* =================================================
                 * EVENT OBJECT
                 * ================================================= */

                const eventData = {
                    api,
                    event,
                    models,
                    Users,
                    Threads,
                    Currencies
                };

                /* =================================================
                 * RUN
                 * ================================================= */

                await Promise.resolve(
                    eventModule.run(eventData)
                );

                /*
                 * KHÔNG IN EVENT JSON.
                 *
                 * DeveloperMode chỉ log tên event,
                 * không log toàn bộ event.
                 */

                if (DeveloperMode === true) {

                    const elapsed =
                        Date.now() - timeStart;

                    logger(
                        `[${time}] ${eventModule.config.name} | ${threadID} | ${elapsed}ms`,
                        "[ Event ]"
                    );
                }

            } catch (error) {

                /*
                 * Không console.log event.
                 */

                const name =
                    eventModule &&
                    eventModule.config
                        ? eventModule.config.name
                        : key;

                logger(
                    `Event ${name} lỗi: ${
                        error && error.message
                            ? error.message
                            : String(error)
                    }`,
                    "[ Event Error ]"
                );
            }
        }
    };
};