/**
 * @warn Do not edit code or edit credits
 * @author D-Jukie
 * @source Disme Project
 */

module.exports = function ({ api }) {
    const moment = require("moment-timezone");
    const botID = api.getCurrentUserID();

    /*
     * ============================================================
     * CONFIG
     * ============================================================
     */

    const ADMINBOT = Array.isArray(global.config?.ADMINBOT)
        ? global.config.ADMINBOT.filter(Boolean)
        : [];

    /*
     * Không spam console khi Facebook trả response khác cấu trúc.
     * Để true nếu muốn debug response.
     */
    const DEBUG = Boolean(
        global.config?.DeveloperMode === true
    );

    /*
     * ============================================================
     * GRAPHQL REQUEST
     * ============================================================
     */

    const form = {
        av: botID,
        fb_api_req_friendly_name:
            "CometNotificationsDropdownQuery",

        fb_api_caller_class:
            "RelayModern",

        doc_id:
            "5025284284225032",

        variables: JSON.stringify({
            count: 5,
            environment: "MAIN_SURFACE",
            menuUseEntryPoint: true,
            scale: 1
        })
    };


    /*
     * ============================================================
     * HELPERS
     * ============================================================
     */

    function debug(...args) {
        if (DEBUG) {
            console.log("[NOTIFICATION DEBUG]", ...args);
        }
    }


    function safeJSONParse(data) {
        if (!data) return null;

        if (typeof data === "object") {
            return data;
        }

        if (typeof data !== "string") {
            return null;
        }

        const text = data.trim();

        if (!text) return null;

        /*
         * Facebook đôi khi trả nhiều JSON/line trong cùng response.
         */
        try {
            return JSON.parse(text);
        } catch (_) {
            // thử tìm JSON object đầu tiên
            const start = text.indexOf("{");
            const end = text.lastIndexOf("}");

            if (start === -1 || end === -1) {
                return null;
            }

            try {
                return JSON.parse(
                    text.slice(start, end + 1)
                );
            } catch (_) {
                return null;
            }
        }
    }


    function getNotificationsRoot(json) {

        if (!json) return null;

        /*
         * Cấu trúc cũ:
         *
         * data.viewer.notifications_page.edges
         */
        if (
            json?.data?.viewer?.notifications_page
        ) {
            return json.data.viewer.notifications_page;
        }


        /*
         * Một số response Relay có thể trả notifications
         * ở các nhánh khác.
         */
        if (
            json?.data?.notifications_page
        ) {
            return json.data.notifications_page;
        }


        if (
            json?.data?.viewer?.notifications
        ) {
            return json.data.viewer.notifications;
        }


        /*
         * Nếu response là errors thì không cố xử lý.
         */
        if (
            Array.isArray(json?.errors) &&
            json.errors.length > 0
        ) {
            debug(
                "Facebook GraphQL trả errors:",
                JSON.stringify(
                    json.errors
                ).slice(0, 2000)
            );

            return null;
        }


        return null;
    }


    function getMinutesDifference(
        notificationDate,
        currentDate
    ) {
        const ms1 =
            notificationDate.getTime();

        const ms2 =
            currentDate.getTime();

        return Math.ceil(
            (ms2 - ms1) /
            (60 * 1000)
        );
    }


    /*
     * ============================================================
     * SEND NOTIFICATION
     * ============================================================
     */

    function sendNotification(notification) {

        if (!notification?.node) {
            return;
        }

        const node =
            notification.node;


        if (
            node.row_type &&
            node.row_type !== "NOTIFICATION"
        ) {
            return;
        }


        const notif =
            node?.notif;


        if (!notif) {
            return;
        }


        const body =
            notif?.body?.text ||
            notif?.body?.text_content ||
            "";


        const link =
            notif?.url ||
            notif?.permalink_url ||
            "";


        /*
         * Facebook có thể trả timestamp dạng string,
         * number hoặc object.
         */
        let timestamp =
            notif?.creation_time?.timestamp;


        if (
            timestamp &&
            typeof timestamp === "object"
        ) {
            timestamp =
                timestamp.timestamp ||
                timestamp.value;
        }


        if (!timestamp) {
            return;
        }


        const timestampNumber =
            Number(timestamp);


        if (
            !Number.isFinite(timestampNumber)
        ) {
            return;
        }


        const createdAt =
            new Date(
                timestampNumber * 1000
            );


        const now =
            new Date();


        /*
         * Chỉ lấy notification mới.
         */
        const minutes =
            getMinutesDifference(
                createdAt,
                now
            );


        if (
            minutes < 0 ||
            minutes > 1
        ) {
            return;
        }


        const time =
            moment
                .tz("Asia/Ho_Chi_Minh")
                .format(
                    "HH:mm:ss DD/MM/YYYY"
                );


        const msg =
            "=== 『 🌸 𝗡𝗢𝗧𝗜𝗙𝗜𝗖𝗔𝗧𝗜𝗢𝗡 🌸 』 ===" +
            "\n\n" +
            "『⏱️』→ 𝗧𝗶𝗺𝗲: " +
            time +
            "\n" +
            "『💬』→ 𝗠𝗲𝘀𝘀𝗮𝗴𝗲: " +
            body +
            "\n" +
            "『🔗』→ 𝗟𝗶𝗻𝗸:\n" +
            link;


        /*
         * Không có admin thì không gửi.
         */
        if (!ADMINBOT.length) {
            return;
        }


        /*
         * Gửi cho admin.
         */
        for (const adminID of ADMINBOT) {

            try {

                api.sendMessage(
                    msg,
                    adminID,
                    error => {

                        if (
                            error &&
                            DEBUG
                        ) {
                            console.log(
                                "[NOTIFICATION DEBUG] Send error:",
                                error
                            );
                        }

                    }
                );

            } catch (error) {

                if (DEBUG) {
                    console.log(
                        "[NOTIFICATION DEBUG] Send exception:",
                        error?.message || error
                    );
                }
            }
        }
    }


    /*
     * ============================================================
     * REQUEST
     * ============================================================
     */

    try {

        api.httpPost(
            "https://www.facebook.com/api/graphql/",
            form,

            (error, response) => {

                /*
                 * ------------------------------------------------
                 * HTTP ERROR
                 * ------------------------------------------------
                 */

                if (error) {

                    if (DEBUG) {
                        console.log(
                            "[NOTIFICATION DEBUG] HTTP Error:",
                            error
                        );
                    }

                    return;
                }


                /*
                 * ------------------------------------------------
                 * EMPTY RESPONSE
                 * ------------------------------------------------
                 */

                if (
                    !response
                ) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * PARSE RESPONSE
                 * ------------------------------------------------
                 */

                const json =
                    safeJSONParse(response);


                if (!json) {

                    if (DEBUG) {
                        console.log(
                            "[NOTIFICATION DEBUG] Response không parse được:",
                            String(response).slice(
                                0,
                                2000
                            )
                        );
                    }

                    return;
                }


                /*
                 * ------------------------------------------------
                 * FACEBOOK GRAPHQL ERROR
                 * ------------------------------------------------
                 */

                if (
                    Array.isArray(
                        json.errors
                    ) &&
                    json.errors.length
                ) {

                    if (DEBUG) {
                        console.log(
                            "[NOTIFICATION DEBUG] GraphQL errors:",
                            JSON.stringify(
                                json.errors
                            ).slice(0, 3000)
                        );
                    }

                    return;
                }


                /*
                 * ------------------------------------------------
                 * GET NOTIFICATION DATA
                 * ------------------------------------------------
                 */

                const notificationRoot =
                    getNotificationsRoot(
                        json
                    );


                /*
                 * Không còn in:
                 *
                 * [NOTIFICATION] Không có data.viewer, bỏ qua.
                 *
                 * vì đây là response không tương thích
                 * với GraphQL query hiện tại.
                 */
                if (!notificationRoot) {

                    debug(
                        "Không tìm thấy notification root."
                    );

                    return;
                }


                /*
                 * ------------------------------------------------
                 * GET EDGES
                 * ------------------------------------------------
                 */

                const notifications =
                    Array.isArray(
                        notificationRoot?.edges
                    )
                        ? notificationRoot.edges
                        : Array.isArray(
                            notificationRoot
                        )
                            ? notificationRoot
                            : [];


                if (!notifications.length) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * PROCESS
                 * ------------------------------------------------
                 */

                for (
                    const notification
                    of notifications
                ) {

                    try {

                        sendNotification(
                            notification
                        );

                    } catch (error) {

                        if (DEBUG) {
                            console.log(
                                "[NOTIFICATION DEBUG] Notification error:",
                                error?.message || error
                            );
                        }
                    }
                }
            }
        );

    } catch (error) {

        if (DEBUG) {

            console.log(
                "[NOTIFICATION DEBUG] Exception:",
                error?.message || error
            );
        }
    }
};