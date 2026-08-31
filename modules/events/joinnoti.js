"use strict";

const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const moment = require("moment-timezone");

module.exports.config = {
    name: "joinnoti",
    eventType: ["log:subscribe"],
    version: "2.0.0",
    author: "Aanh",
    description: "Thông báo thành viên mới tham gia nhóm"
};

// ==========================================================
// CẤU HÌNH
// ==========================================================

const DELETE_TIME = 60000;
const VIDEO_TIMEOUT = 120000;
const MAX_VIDEO_TRY = 8;
const MAX_VIDEO_SIZE = 500 * 1024 * 1024;

// ==========================================================
// VIDEO RIÊNG KHI BOT VÀO NHÓM
// ==========================================================

const BOT_JOIN_VIDEO =
    "https://files.catbox.moe/n8m4ie.mp4";

// ==========================================================
// VIDEO RANDOM KHI THÀNH VIÊN KHÁC VÀO
// ==========================================================

const RANDOM_VIDEOS = [
    "https://i.imgur.com/yXmwWRn.mp4",
    "https://i.imgur.com/bGbUEuB.mp4",
    "https://i.imgur.com/sXpNXzp.mp4",
    "https://i.imgur.com/S1QMCtt.mp4",
    "https://i.imgur.com/0mADwWP.mp4",
    "https://i.imgur.com/rnhcpv8.mp4",
    "https://i.imgur.com/gi5VtDj.mp4",
    "https://i.imgur.com/gpGq8Rz.mp4",
    "https://i.imgur.com/y1C6YqX.mp4",
    "https://i.imgur.com/83BA3L0.mp4",
    "https://i.imgur.com/OLgehvl.mp4",
    "https://i.imgur.com/SWINAmC.mp4",
    "https://i.imgur.com/iEDBQcM.mp4",
    "https://i.imgur.com/c3BqoXV.mp4",
    "https://i.imgur.com/9FeoxqQ.mp4",
    "https://i.imgur.com/Y80DcM9.mp4",
    "https://i.imgur.com/MpPGjjz.mp4",
    "https://i.imgur.com/BNS4xZk.mp4",
    "https://i.imgur.com/UWbEfhN.mp4",
    "https://i.imgur.com/apoBMiH.mp4",
    "https://i.imgur.com/XNk8L61.mp4",
    "https://i.imgur.com/NqYh8QQ.mp4",
    "https://i.imgur.com/tE1vqgv.mp4",
    "https://i.imgur.com/1E32c69.mp4",
    "https://i.imgur.com/pe8wbpk.mp4",
    "https://i.imgur.com/x818gBi.mp4",
    "https://i.imgur.com/EE6yFDf.mp4",
    "https://i.imgur.com/6g4Abkd.mp4",
    "https://i.imgur.com/pgTByLl.mp4",
    "https://i.imgur.com/axZSwP5.mp4",
    "https://i.imgur.com/SVqByRi.mp4",
    "https://i.imgur.com/IpGGWqI.mp4",
    "https://i.imgur.com/ak4Ufsz.mp4",
    "https://i.imgur.com/X8tOhWY.mp4",
    "https://i.imgur.com/ASbiICR.mp4",
    "https://i.imgur.com/jmJqneU.mp4",
    "https://i.imgur.com/dP2qiYG.mp4",
    "https://i.imgur.com/3bTruRd.mp4",
    "https://i.imgur.com/Ud9R04f.mp4",
    "https://i.imgur.com/vxQ0ALk.mp4",
    "https://i.imgur.com/P1c4v43.mp4",
    "https://i.imgur.com/BcbVeBP.mp4",
    "https://i.imgur.com/LaEHPw9.mp4",
    "https://i.imgur.com/6RnSaFW.mp4",
    "https://i.imgur.com/u80RQlL.mp4",
    "https://i.imgur.com/MEZkXS2.mp4",
    "https://i.imgur.com/MiL7BGF.mp4",
    "https://i.imgur.com/WH6edoq.mp4",
    "https://i.imgur.com/8xJjbIH.mp4",
    "https://i.imgur.com/GfcTwy9.mp4",
    "https://i.imgur.com/7RHMuFO.mp4",
    "https://i.imgur.com/4M1QBuz.mp4",
    "https://i.imgur.com/OYdyML6.mp4",
    "https://i.imgur.com/Nghrx6g.mp4",
    "https://i.imgur.com/HplKuN5.mp4",
    "https://i.imgur.com/CLZt0fa.mp4",
    "https://i.imgur.com/SyLwNXl.mp4",
    "https://i.imgur.com/3Y2IgVA.mp4",
    "https://i.imgur.com/5VaEWKu.mp4",
    "https://i.imgur.com/PcKkUB4.mp4",
    "https://i.imgur.com/HtnBWC6.mp4",
    "https://i.imgur.com/ZtPj2Hj.mp4",
    "https://i.imgur.com/lIbsds2.mp4",
    "https://i.imgur.com/Sbk0J2U.mp4",
    "https://i.imgur.com/Aj7be4U.mp4",
    "https://i.imgur.com/dcMnWMH.mp4",
    "https://i.imgur.com/CIZUWte.mp4",
    "https://i.imgur.com/XVD4GCr.mp4",
    "https://i.imgur.com/m57w23u.mp4",
    "https://i.imgur.com/ylXQA0R.mp4",
    "https://i.imgur.com/JWo7Rj6.mp4",
    "https://i.imgur.com/eEXTCiJ.mp4",
    "https://i.imgur.com/jJKZ8M0.mp4",
    "https://i.imgur.com/TTcUuqn.mp4",
    "https://i.imgur.com/8cf8VQv.mp4",
    "https://i.imgur.com/JhRR4w0.mp4",
    "https://i.imgur.com/CYAySrg.mp4",
    "https://i.imgur.com/uNvLw8F.mp4",
    "https://i.imgur.com/8xcyhxO.mp4",
    "https://i.imgur.com/mfb95ud.mp4",
    "https://i.imgur.com/7XTA4qn.mp4",
    "https://i.imgur.com/bCJy3M1.mp4",
    "https://i.imgur.com/tWgvBR3.mp4",
    "https://i.imgur.com/QlkdWlG.mp4",
    "https://i.imgur.com/MOCvmUE.mp4",
    "https://i.imgur.com/MXR4xzR.mp4",
    "https://i.imgur.com/SEDHzNr.mp4",
    "https://i.imgur.com/pqjtgFS.mp4",
    "https://i.imgur.com/6y3Wgk4.mp4",
    "https://i.imgur.com/EsbOUvz.mp4",
    "https://i.imgur.com/pX10O8I.mp4",
    "https://i.imgur.com/xZgKiBD.mp4",
    "https://i.imgur.com/O1OpB5a.mp4",
    "https://i.imgur.com/LxoOdt4.mp4",
    "https://i.imgur.com/ru98Qa8.mp4",
    "https://i.imgur.com/dRZzs3k.mp4",
    "https://i.imgur.com/mLDhyeZ.mp4",
    "https://i.imgur.com/SqjHpUX.mp4",
    "https://i.imgur.com/hXl02GI.mp4",
    "https://i.imgur.com/fsmlWbN.mp4",
    "https://i.imgur.com/voHNL7N.mp4",
    "https://i.imgur.com/IZ91gXB.mp4",
    "https://i.imgur.com/np2Q1aj.mp4",
    "https://i.imgur.com/jJ37JJm.mp4",
    "https://i.imgur.com/PAUWmN8.mp4",
    "https://i.imgur.com/H0HZrHN.mp4",
    "https://i.imgur.com/869Hj8s.mp4",
    "https://i.imgur.com/wu01Gms.mp4",
    "https://i.imgur.com/mRqbv3L.mp4",
    "https://i.imgur.com/QSNHIsN.mp4",
    "https://i.imgur.com/f7s3IME.mp4",
    "https://i.imgur.com/BCg60DQ.mp4",
    "https://i.imgur.com/vUlDjQp.mp4",
    "https://i.imgur.com/MZ24903.mp4",
    "https://i.imgur.com/8C3tkAj.mp4",
    "https://i.imgur.com/MQ6GyuZ.mp4",
    "https://i.imgur.com/JCVvSio.mp4",
    "https://i.imgur.com/QFCHGZu.mp4",
    "https://i.imgur.com/6qIKkvf.mp4",
    "https://i.imgur.com/Uf3bkhG.mp4",
    "https://i.imgur.com/VUX1f5q.mp4",
    "https://i.imgur.com/NjvdsDx.mp4",
    "https://i.imgur.com/fIWCGkV.mp4",
    "https://i.imgur.com/3e7rCC2.mp4",
    "https://i.imgur.com/THZLbFy.mp4",
    "https://i.imgur.com/iUyOq33.mp4",
    "https://i.imgur.com/o14Z5Q6.mp4",
    "https://i.imgur.com/yMfosnw.mp4",
    "https://i.imgur.com/zT8oHG8.mp4",
    "https://i.imgur.com/PmiZtKo.mp4",
    "https://i.imgur.com/1ibrp7n.mp4",
    "https://i.imgur.com/d0mIk7i.mp4",
    "https://i.imgur.com/Sa2F3xI.mp4",
    "https://i.imgur.com/adTko0s.mp4",
    "https://i.imgur.com/LSQF1fo.mp4",
    "https://i.imgur.com/yTs4Zr4.mp4",
    "https://i.imgur.com/O9rxnFk.mp4",
    "https://i.imgur.com/TcEfOM2.mp4",
    "https://i.imgur.com/fizefIf.mp4",
    "https://i.imgur.com/OCiLA50.mp4",
    "https://i.imgur.com/x7wwddZ.mp4",
    "https://i.imgur.com/94lNxgu.mp4",
    "https://i.imgur.com/WGJ2bRs.mp4",
    "https://i.imgur.com/G2jhc3i.mp4",
    "https://i.imgur.com/Bignxwa.mp4",
    "https://i.imgur.com/2bgfxp3.mp4",
    "https://i.imgur.com/MQUJNlc.mp4",
    "https://i.imgur.com/ZCeLq7H.mp4",
    "https://i.imgur.com/zanzgNn.mp4",
    "https://i.imgur.com/9slvvhC.mp4",
    "https://i.imgur.com/R4uYMsI.mp4",
    "https://i.imgur.com/gYQJMUW.mp4",
    "https://i.imgur.com/20gZzb1.mp4",
    "https://i.imgur.com/NGDakxL.mp4",
    "https://i.imgur.com/kZJYB6z.mp4",
    "https://i.imgur.com/OFBBzi7.mp4",
    "https://i.imgur.com/Cf5YhTp.mp4",
    "https://i.imgur.com/9GPECna.mp4",
    "https://i.imgur.com/6mAaiig.mp4",
    "https://i.imgur.com/QT3Wccr.mp4",
    "https://i.imgur.com/BAUyi0i.mp4",
    "https://i.imgur.com/9mt5uQ9.mp4",
    "https://i.imgur.com/tNmxI10.mp4",
    "https://i.imgur.com/mlxpDez.mp4",
    "https://i.imgur.com/gkJgysl.mp4",
    "https://i.imgur.com/sWK6B05.mp4",
    "https://i.imgur.com/yG97dVV.mp4",
    "https://i.imgur.com/aYOuJz5.mp4",
    "https://i.imgur.com/iGYbVki.mp4",
    "https://i.imgur.com/XzgivmH.mp4",
    "https://i.imgur.com/r1CtIqU.mp4",
    "https://i.imgur.com/NtmTF85.mp4",
    "https://i.imgur.com/3tHKYgd.mp4",
    "https://i.imgur.com/q8q9dwy.mp4",
    "https://i.imgur.com/nHPNoVs.mp4",
    "https://i.imgur.com/5UJsfSX.mp4",
    "https://i.imgur.com/SqI58hS.mp4",
    "https://i.imgur.com/kzJK1xU.mp4",
    "https://i.imgur.com/XAqmhds.mp4",
    "https://i.imgur.com/J4GkW5w.mp4",
    "https://i.imgur.com/vSYMhIe.mp4",
    "https://i.imgur.com/Wt4m1Uf.mp4",
    "https://i.imgur.com/vDurfRa.mp4",
    "https://i.imgur.com/F8RhBMG.mp4",
    "https://i.imgur.com/pGmt6mQ.mp4",
    "https://i.imgur.com/TKtg9H8.mp4",
    "https://i.imgur.com/ZCXEEoI.mp4",
    "https://i.imgur.com/S7yGxq3.mp4",
    "https://i.imgur.com/LKwDIxW.mp4",
    "https://i.imgur.com/3t2io2m.mp4",
    "https://i.imgur.com/UlmoqB4.mp4",
    "https://i.imgur.com/WgT7lf7.mp4",
    "https://i.imgur.com/4vQwCDj.mp4",
    "https://i.imgur.com/GtUfTHg.mp4",
    "https://i.imgur.com/3EzsldO.mp4",
    "https://i.imgur.com/krhXCYP.mp4",
    "https://i.imgur.com/J0jpQZT.mp4",
    "https://i.imgur.com/GM22QHF.mp4",
    "https://i.imgur.com/XkofsA8.mp4",
    "https://i.imgur.com/yLwSTHP.mp4",
    "https://i.imgur.com/J7hkYwy.mp4",
    "https://i.imgur.com/0UV219s.mp4",
    "https://i.imgur.com/G0bLNUJ.mp4",
    "https://i.imgur.com/0d5ZgRm.mp4",
    "https://i.imgur.com/Fo8ZD79.mp4",
    "https://i.imgur.com/R4ahRlc.mp4",
    "https://i.imgur.com/k2GRkgf.mp4",
    "https://i.imgur.com/K4WllIW.mp4",
    "https://i.imgur.com/Cx4TQyX.mp4",
    "https://i.imgur.com/H2865lJ.mp4",
    "https://i.imgur.com/vCbrxRn.mp4",
    "https://i.imgur.com/OXCGkEp.mp4",
    "https://i.imgur.com/jlmECIM.mp4",
    "https://i.imgur.com/HCBYfUn.mp4",
    "https://i.imgur.com/tAmVhh5.mp4",
    "https://i.imgur.com/ojt5Pou.mp4",
    "https://i.imgur.com/MzU67E6.mp4",
    "https://i.imgur.com/2fHPmRq.mp4",
    "https://i.imgur.com/lhYdyUT.mp4",
    "https://i.imgur.com/VkVM1US.mp4",
    "https://i.imgur.com/arbi4DK.mp4",
    "https://i.imgur.com/8h23MAZ.mp4",
    "https://i.imgur.com/rRMf47S.mp4",
    "https://i.imgur.com/pW0zCKF.mp4",
    "https://i.imgur.com/R1v7i9p.mp4",
    "https://i.imgur.com/UjzN6wh.mp4",
    "https://i.imgur.com/uZY6C3Z.mp4",
    "https://i.imgur.com/3KlNh8C.mp4",
    "https://i.imgur.com/6UzVMwL.mp4",
    "https://i.imgur.com/g3Z55z1.mp4",
    "https://i.imgur.com/brDS2kc.mp4",
    "https://i.imgur.com/cSluyGh.mp4",
    "https://i.imgur.com/WUJyeMB.mp4",
    "https://i.imgur.com/kIyC0Fy.mp4",
    "https://i.imgur.com/v8L0Z7o.mp4",
    "https://i.imgur.com/2BoMRkc.mp4",
    "https://i.imgur.com/5vJc0Sx.mp4",
    "https://i.imgur.com/zu06v3Z.mp4",
    "https://i.imgur.com/PUBA5eQ.mp4",
    "https://i.imgur.com/P0g76I6.mp4",
    "https://i.imgur.com/xwwPHDT.mp4",
    "https://i.imgur.com/envxZdQ.mp4",
    "https://i.imgur.com/OWmVzHg.mp4",
    "https://i.imgur.com/8yPcqlu.mp4",
    "https://i.imgur.com/VtUs9EE.mp4",
    "https://i.imgur.com/y6n6QPh.mp4",
    "https://i.imgur.com/nPA9V37.mp4",
    "https://i.imgur.com/ubGTMQB.mp4",
    "https://i.imgur.com/UBKXK8v.mp4",
    "https://i.imgur.com/VaTa6SA.mp4",
    "https://i.imgur.com/KpDyqtX.mp4",
    "https://i.imgur.com/qQf9xNg.mp4",
    "https://i.imgur.com/QL49Hve.mp4",
    "https://i.imgur.com/cb7tqm3.mp4",
    "https://i.imgur.com/2JL5Zb7.mp4",
    "https://i.imgur.com/7FOMBAE.mp4",
    "https://i.imgur.com/CTpVbbf.mp4",
    "https://i.imgur.com/swiKfQx.mp4",
    "https://i.imgur.com/HY2F8gg.mp4",
    "https://i.imgur.com/LrFENbH.mp4",
    "https://i.imgur.com/hGPQ2Ca.mp4",
    "https://i.imgur.com/AggzTzb.mp4",
    "https://i.imgur.com/19mT2vt.mp4",
    "https://i.imgur.com/iK1sTSc.mp4",
    "https://i.imgur.com/RIXOHK7.mp4",
    "https://i.imgur.com/j3dnjCC.mp4",
    "https://i.imgur.com/nSjDAY0.mp4",
    "https://i.imgur.com/hrKfsre.mp4",
    "https://i.imgur.com/cl6nDtR.mp4",
    "https://i.imgur.com/J7AeGlS.mp4",
    "https://i.imgur.com/fEuXl5E.mp4",
    "https://i.imgur.com/kMNuv22.mp4",
    "https://i.imgur.com/XmSH5A4.mp4",
    "https://i.imgur.com/lixK2bU.mp4",
    "https://i.imgur.com/yIkrtwJ.mp4"
];

const VIDEO_LIST = [
    ...new Set(
        RANDOM_VIDEOS.filter(url =>
            typeof url === "string" &&
            /^https:\/\/i\.imgur\.com\/[A-Za-z0-9]+\.mp4$/.test(url)
        )
    )
];

// ==========================================================
// LẤY BOT ID
// ==========================================================

function getBotID(api) {
    try {
        if (api && typeof api.getCurrentUserID === "function") {
            return String(api.getCurrentUserID());
        }
    } catch (e) {}

    return "";
}

// ==========================================================
// LẤY TÊN USER
// ==========================================================

async function getUserName(api, uid) {
    if (!uid) return "Không xác định";

    try {
        const info = await api.getUserInfo(String(uid));
        const user = info && info[String(uid)];

        if (user && user.name) {
            return String(user.name);
        }
    } catch (e) {}

    return String(uid);
}

// ==========================================================
// LẤY TÊN NHÓM
// ==========================================================

async function getThreadName(api, threadID) {
    try {
        const info = await api.getThreadInfo(threadID);

        if (info && info.threadName) {
            return String(info.threadName);
        }
    } catch (e) {}

    return "Nhóm không tên";
}

// ==========================================================
// LẤY USER ID
// ==========================================================

function getUserID(user) {
    if (!user) return "";

    return String(
        user.userFbId ||
        user.userId ||
        user.id ||
        ""
    );
}

// ==========================================================
// TỰ XÓA TIN NHẮN
// ==========================================================

function autoDelete(api, messageID) {
    if (!messageID) return;

    setTimeout(() => {
        try {
            api.unsendMessage(messageID, () => {});
        } catch (e) {}
    }, DELETE_TIME);
}

// ==========================================================
// TẢI VIDEO DẠNG STREAM
// ==========================================================

async function downloadVideo(url, filePath) {
    const response = await axios({
        method: "GET",
        url,
        responseType: "stream",
        timeout: VIDEO_TIMEOUT,
        maxRedirects: 10,
        maxContentLength: MAX_VIDEO_SIZE,
        maxBodyLength: MAX_VIDEO_SIZE,
        headers: {
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            "Accept":
                "video/mp4,video/*,*/*"
        },
        validateStatus: status =>
            status >= 200 && status < 300
    });

    return new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(filePath);
        let totalSize = 0;

        response.data.on("data", chunk => {
            totalSize += chunk.length;

            if (totalSize > MAX_VIDEO_SIZE) {
                response.data.destroy(
                    new Error("Video vượt quá giới hạn 500MB")
                );
                writer.destroy();
                return;
            }
        });

        response.data.on("error", error => {
            try {
                writer.destroy();
            } catch (e) {}

            reject(error);
        });

        writer.on("error", reject);

        writer.on("finish", () => {
            resolve(filePath);
        });

        response.data.pipe(writer);
    });
}

// ==========================================================
// CHỌN VIDEO RANDOM
// ==========================================================

function getRandomVideo(excluded = []) {
    const available = VIDEO_LIST.filter(
        url => !excluded.includes(url)
    );

    const list =
        available.length > 0
            ? available
            : VIDEO_LIST;

    if (!list.length) {
        return null;
    }

    return list[
        Math.floor(Math.random() * list.length)
    ];
}

// ==========================================================
// GỬI VIDEO + NỘI DUNG CÙNG LÚC
// ==========================================================

async function sendVideo(
    api,
    threadID,
    videoURL,
    body,
    mentions = []
) {
    const cacheDir = path.join(
        process.cwd(),
        "cache"
    );

    const filePath = path.join(
        cacheDir,
        `join_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2)}.mp4`
    );

    try {
        await fs.ensureDir(cacheDir);

        console.log(
            "[JOINNOTI] Đang tải video:",
            videoURL
        );

        await downloadVideo(
            videoURL,
            filePath
        );

        if (
            !fs.existsSync(filePath) ||
            fs.statSync(filePath).size <= 0
        ) {
            throw new Error(
                "File video tải về rỗng."
            );
        }

        const fileSize =
            fs.statSync(filePath).size;

        console.log(
            "[JOINNOTI] Đã tải:",
            (fileSize / 1024 / 1024).toFixed(2),
            "MB"
        );

        const result =
            await new Promise(
                (resolve, reject) => {
                    const messageData = {
                        body: body || "",
                        attachment:
                            fs.createReadStream(
                                filePath
                            )
                    };

                    if (
                        Array.isArray(mentions) &&
                        mentions.length > 0
                    ) {
                        messageData.mentions =
                            mentions;
                    }

                    api.sendMessage(
                        messageData,
                        threadID,
                        (error, info) => {
                            if (error) {
                                reject(error);
                                return;
                            }

                            resolve(info);
                        }
                    );
                }
            );

        if (
            result &&
            result.messageID
        ) {
            autoDelete(
                api,
                result.messageID
            );
        }

        console.log(
            "[JOINNOTI] Gửi video thành công."
        );

        return true;

    } catch (error) {
        console.log(
            "[JOINNOTI] Video lỗi:",
            error && error.message
                ? error.message
                : error
        );

        return false;

    } finally {
        setTimeout(() => {
            try {
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            } catch (e) {}
        }, 5000);
    }
}

// ==========================================================
// GỬI TEXT DỰ PHÒNG
// ==========================================================

async function sendText(
    api,
    threadID,
    body,
    mentions = []
) {
    return new Promise(resolve => {
        const messageData = {
            body: body || ""
        };

        if (
            Array.isArray(mentions) &&
            mentions.length > 0
        ) {
            messageData.mentions =
                mentions;
        }

        api.sendMessage(
            messageData,
            threadID,
            (error, info) => {
                if (
                    info &&
                    info.messageID
                ) {
                    autoDelete(
                        api,
                        info.messageID
                    );
                }

                resolve(!error);
            }
        );
    });
}

// ==========================================================
// TẠO MENTION
// ==========================================================

function createMention(
    body,
    name,
    uid,
    searchFrom = 0
) {
    const tag = `@${name}`;

    const index = body.indexOf(
        tag,
        searchFrom
    );

    if (index === -1) {
        return null;
    }

    return {
        tag,
        id: String(uid),
        fromIndex: index,
        length: tag.length
    };
}

// ==========================================================
// MAIN
// ==========================================================

module.exports.run = async function ({
    api,
    event
}) {
    try {
        if (!event) return;

        const type =
            event.logMessageType || "";

        if (
            type !== "log:subscribe"
        ) {
            return;
        }

        const data =
            event.logMessageData || {};

        const threadID =
            String(
                event.threadID || ""
            );

        if (!threadID) return;

        // ==================================================
        // BOT ID
        // ==================================================

        const botID =
            getBotID(api);

        if (!botID) {
            console.log(
                "[JOINNOTI] Không lấy được BOT ID."
            );
            return;
        }

        // ==================================================
        // ĐỌC CONFIG
        // ==================================================

        let config = {};

        try {
            const configPath =
                path.join(
                    process.cwd(),
                    "config.json"
                );

            if (
                await fs.pathExists(
                    configPath
                )
            ) {
                config =
                    await fs.readJson(
                        configPath
                    );
            }
        } catch (error) {
            console.log(
                "[JOINNOTI] config.json lỗi:",
                error.message
            );
        }

        const prefix =
            String(
                config.PREFIX || "."
            ).trim();

        const botName =
            String(
                config.BOTNAME ||
                "MiraiProject"
            ).trim();

        const adminName =
            String(
                config.ADMINNAME ||
                config.ADMIND_NAME ||
                config.ADMIN_NAME ||
                "Gia Hưng"
            ).trim();

        // ==================================================
        // THỜI GIAN
        // ==================================================

        const time =
            moment
                .tz("Asia/Ho_Chi_Minh")
                .format(
                    "HH:mm:ss • DD/MM/YYYY"
                );

        // ==================================================
        // TÊN NHÓM
        // ==================================================

        const threadName =
            await getThreadName(
                api,
                threadID
            );

        // ==================================================
        // NGƯỜI THÊM
        // ==================================================

        const authorID =
            String(
                event.author ||
                data.author ||
                event.senderID ||
                ""
            );

        const authorName =
            await getUserName(
                api,
                authorID
            );

        // ==================================================
        // DANH SÁCH NGƯỜI ĐƯỢC THÊM
        // ==================================================

        const participants =
            Array.isArray(
                data.addedParticipants
            )
                ? data.addedParticipants
                : [];

        if (!participants.length) {
            return;
        }

        // ==================================================
        // KIỂM TRA BOT CÓ VÀO NHÓM KHÔNG
        // ==================================================

        const botJoined =
            participants.some(
                user =>
                    getUserID(user) ===
                    botID
            );

        // ==================================================
        // BOT VÀO NHÓM
        // ==================================================

        if (botJoined) {
            console.log(
                "[JOINNOTI] BOT vừa vào nhóm:",
                threadID
            );

            // ==================================================
            // ĐỔI NICKNAME BOT
            // ==================================================

            try {
                if (
                    typeof api.changeNickname ===
                    "function"
                ) {
                    await new Promise(
                        resolve => {
                            api.changeNickname(
                                `[ ${prefix} ]•${botName}`,
                                threadID,
                                botID,
                                () => resolve()
                            );
                        }
                    );
                }
            } catch (error) {
                console.log(
                    "[JOINNOTI] Đổi nickname lỗi:",
                    error.message
                );
            }

            // ==================================================
            // THÔNG BÁO BOT VÀO
            // CHỈ THAY ĐỔI NỘI DUNG NÀY
            // ==================================================

            const welcome =
`Kết nối thành công...
Đang lấy dữ liệu nhóm
Dữ liệu : Hoàn tất
🎉 Xin chào mọi người! Mình là bot của ${adminName}
🕐 ${time}
🌷 Rất vui được đồng hành cùng mọi người!
📚 Dùng ${prefix}help all để xem toàn bộ lệnh.
╰─❀ HELLO ❀─╯`;

            const botMentions = [];

            // Giữ nguyên mention người thêm
            // nhưng không làm thay đổi nội dung BOT JOIN
            const authorMention =
                createMention(
                    welcome,
                    authorName,
                    authorID
                );

            if (authorMention) {
                botMentions.push(
                    authorMention
                );
            }

            // ==================================================
            // BOT JOIN → VIDEO CATBOX
            // ==================================================

            const success =
                await sendVideo(
                    api,
                    threadID,
                    BOT_JOIN_VIDEO,
                    welcome,
                    botMentions
                );

            if (!success) {
                console.log(
                    "[JOINNOTI] Video bot join lỗi → gửi chữ."
                );

                await sendText(
                    api,
                    threadID,
                    welcome,
                    botMentions
                );
            }

            return;
        }

        // ==================================================
        // LỌC THÀNH VIÊN THƯỜNG
        // ==================================================

        const members =
            participants.filter(
                user => {
                    const uid =
                        getUserID(user);

                    return (
                        uid &&
                        uid !== botID
                    );
                }
            );

        if (!members.length) {
            return;
        }

        // ==================================================
        // LẤY SỐ THÀNH VIÊN HIỆN TẠI
        // ==================================================

        let memberCount = 0;

        try {
            const info =
                await api.getThreadInfo(
                    threadID
                );

            if (
                info &&
                Array.isArray(
                    info.participantIDs
                )
            ) {
                memberCount =
                    info.participantIDs.length;
            }
        } catch (e) {}

        // ==================================================
        // NẾU KHÔNG LẤY ĐƯỢC → TẠM TÍNH
        // ==================================================

        if (!memberCount) {
            memberCount =
                members.length;
        }

        // ==================================================
        // TÍNH STT
        // ==================================================

        const firstNumber =
            Math.max(
                1,
                memberCount -
                members.length +
                1
            );

        // ==================================================
        // TẠO DANH SÁCH TÊN
        // ==================================================

        const memberLines = [];
        const memberNumbers = [];
        const memberData = [];

        for (
            let i = 0;
            i < members.length;
            i++
        ) {
            const user =
                members[i];

            const uid =
                getUserID(user);

            if (!uid) continue;

            let name =
                user.fullName ||
                user.name ||
                "";

            if (!name) {
                name =
                    await getUserName(
                        api,
                        uid
                    );
            }

            name =
                String(name).trim();

            const tag =
                `@${name}`;

            memberLines.push(
                `👤 ${tag}`
            );

            memberNumbers.push(
                firstNumber + i
            );

            memberData.push({
                uid,
                name,
                tag
            });
        }

        if (!memberData.length) {
            return;
        }

        // ==================================================
        // NỘI DUNG PREVIEW TVM
        // GIỮ NGUYÊN
        // ==================================================

        const body =
`🎉 Chào mừng ${memberLines.join("\n")}
đã đến với nhóm: ${threadName} Bạn là thành viên thứ: ${memberNumbers.join(", ")} của nhóm\n💌 Người mời: @${authorName}
🕐 ${time}
🌷 Chúc bạn có những phút giây thật vui cùng mọi người!
╰─❀ Welcome ❀─╯`;

        // ==================================================
        // TẠO MENTIONS
        // ==================================================

        const mentions = [];
        let searchFrom = 0;

        for (
            const member of memberData
        ) {
            const mention =
                createMention(
                    body,
                    member.name,
                    member.uid,
                    searchFrom
                );

            if (mention) {
                mentions.push(
                    mention
                );

                searchFrom =
                    mention.fromIndex +
                    mention.length;
            }
        }

        // ==================================================
        // MENTION NGƯỜI MỜI
        // ==================================================

        if (authorID) {
            const inviterMention =
                createMention(
                    body,
                    authorName,
                    authorID,
                    0
                );

            if (inviterMention) {
                mentions.push(
                    inviterMention
                );
            }
        }

        // ==================================================
        // GỬI VIDEO RANDOM
        // ==================================================

        const success =
            await sendRandomJoinVideo(
                api,
                threadID,
                body,
                mentions
            );

        // ==================================================
        // VIDEO LỖI → GỬI TEXT
        // ==================================================

        if (!success) {
            console.log(
                "[JOINNOTI] Không gửi được video random → gửi chữ."
            );

            await sendText(
                api,
                threadID,
                body,
                mentions
            );
        }

    } catch (error) {
        console.error(
            "[JOINNOTI] ERROR:",
            error &&
            error.stack
                ? error.stack
                : error
        );
    }
};

// ==========================================================
// RANDOM VIDEO + THỬ NHIỀU LINK
// ==========================================================

async function sendRandomJoinVideo(
    api,
    threadID,
    body,
    mentions = []
) {
    const tried = [];

    const maxTry =
        Math.min(
            MAX_VIDEO_TRY,
            VIDEO_LIST.length
        );

    for (
        let i = 0;
        i < maxTry;
        i++
    ) {
        const video =
            getRandomVideo(
                tried
            );

        if (!video) {
            break;
        }

        tried.push(video);

        console.log(
            `[JOINNOTI] Thử video ${i + 1}/${maxTry}`
        );

        const success =
            await sendVideo(
                api,
                threadID,
                video,
                body,
                mentions
            );

        if (success) {
            return true;
        }

        await new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    1000
                )
        );
    }

    return false;
}

// ==========================================================
// LOAD
// ==========================================================

console.log(
    "[JOINNOTI] joinnoti.js loaded successfully."
);