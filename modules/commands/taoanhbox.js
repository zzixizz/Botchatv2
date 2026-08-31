module.exports.config = {
  name: "taoanhbox",
  version: "7.0.0",
  hasPermssion: 1,
  credits: "HungPrcd",
  description: "Tạo ảnh thông tin nhóm giao diện Cyberpunk Hologram 3D",
  commandCategory: "Nhóm",
  usages: "taoanhbox",
  cooldowns: 5
};

const Canvas = require("canvas");
const fs = require("fs-extra");
const axios = require("axios");

/* =========================================================
 * FONT
 * ========================================================= */

const FONT_REGULAR_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";
const FONT_BOLD_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";

let FONT_REGULAR = "DejaVu Sans";
let FONT_BOLD = "DejaVu Sans";

try {
  if (fs.existsSync(FONT_REGULAR_PATH)) {
    Canvas.registerFont(FONT_REGULAR_PATH, { family: "TaoAnhBoxRegular" });
    FONT_REGULAR = "TaoAnhBoxRegular";
  }
} catch (e) {
  console.log("[FONT] Không đăng ký được regular:", e.message);
}

try {
  if (fs.existsSync(FONT_BOLD_PATH)) {
    Canvas.registerFont(FONT_BOLD_PATH, { family: "TaoAnhBoxBold" });
    FONT_BOLD = "TaoAnhBoxBold";
  }
} catch (e) {
  console.log("[FONT] Không đăng ký được bold:", e.message);
}


/* =========================================================
 * NORMALIZE TÊN
 * ========================================================= */

function normalizeName(value) {
  if (value === undefined || value === null) return "";
  let text = String(value);
  try {
    text = text.normalize("NFKC");
  } catch (e) {}
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return text.replace(/\s+/gu, " ").trim();
}


/* =========================================================
 * TÊN NHÓM
 * ========================================================= */

function getGroupName(threadInfo) {
  const possibleNames = [
    threadInfo && threadInfo.name,
    threadInfo && threadInfo.threadName,
    threadInfo && threadInfo.title
  ];

  for (const value of possibleNames) {
    const name = normalizeName(value);
    if (name) return name;
  }
  return "Nhóm không tên";
}


/* =========================================================
 * ROUNDED RECT
 * ========================================================= */

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}


/* =========================================================
 * FIT TEXT & WRAP
 * ========================================================= */

function fitText(ctx, text, maxWidth, maxSize, minSize) {
  let size = maxSize;
  while (size >= minSize) {
    ctx.font = `bold ${size}px "${FONT_BOLD}"`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

function wrapGroupName(ctx, text, maxWidth, maxSize, minSize) {
  const size = fitText(ctx, text, maxWidth, maxSize, minSize);
  ctx.font = `bold ${size}px "${FONT_BOLD}"`;

  if (ctx.measureText(text).width <= maxWidth) {
    return { lines: [text], size };
  }

  const words = text.split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const test = current ? current + " " + word : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length === 1) {
    const result = [];
    let line = "";
    for (const char of text) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        result.push(line);
        line = char;
      } else {
        line = test;
      }
    }
    if (line) result.push(line);
    return { lines: result.slice(0, 2), size: Math.min(size, 48) };
  }

  return { lines: lines.slice(0, 2), size: Math.min(size, 52) };
}


/* =========================================================
 * DOWNLOAD BUFFER
 * ========================================================= */

async function downloadBuffer(url) {
  if (!url) return null;
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 12000,
      maxRedirects: 5,
      validateStatus: status => status >= 200 && status < 400,
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    if (response.data && response.data.length > 100) {
      return Buffer.from(response.data);
    }
  } catch (e) {
    console.log("[IMAGE] Download lỗi:", url, e.message);
  }
  return null;
}

async function validImageBuffer(buffer) {
  if (!buffer) return false;
  try {
    await Canvas.loadImage(buffer);
    return true;
  } catch (e) {
    return false;
  }
}


/* =========================================================
 * AVATAR PROCESSING
 * ========================================================= */

async function getUserAvatar(api, user) {
  const id = String(user.id);
  const directUrls = [
    user.thumbSrc, user.avatarUrl, user.profilePic,
    user.photoUrl, user.avatar, user.picture, user.image
  ].filter(url => typeof url === "string" && /^https?:\/\//i.test(url));

  for (const url of directUrls) {
    const buffer = await downloadBuffer(url);
    if (await validImageBuffer(buffer)) return buffer;
  }

  try {
    if (api && typeof api.getUserInfo === "function") {
      const result = await api.getUserInfo(id);
      let info = result && result[id] ? result[id] : result;
      if (info) {
        const urls = [
          info.thumbSrc, info.avatarUrl, info.profilePic,
          info.photoUrl, info.avatar, info.picture, info.image
        ].filter(url => typeof url === "string" && /^https?:\/\//i.test(url));

        for (const url of urls) {
          const buffer = await downloadBuffer(url);
          if (await validImageBuffer(buffer)) return buffer;
        }
      }
    }
  } catch (e) {}

  const fallbackUrls = [
    `https://graph.facebook.com/${id}/picture?width=512&height=512&type=large`,
    `https://graph.facebook.com/${id}/picture?type=large`
  ];

  for (const url of fallbackUrls) {
    const buffer = await downloadBuffer(url);
    if (await validImageBuffer(buffer)) return buffer;
  }

  return null;
}

function drawDefaultAvatar(ctx, x, y, size) {
  const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, "#06B6D4");
  gradient.addColorStop(1, "#3B82F6");

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size * 0.38, size * 0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size * 0.82, size * 0.29, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

async function drawAvatar(ctx, api, user, x, y, size, isAdmin) {
  const buffer = await getUserAvatar(api, user);

  ctx.save();
  // Neon Cyber Glow
  ctx.shadowColor = isAdmin ? "#F59E0B" : "#06B6D4";
  ctx.shadowBlur = isAdmin ? 20 : 12;
  ctx.shadowOffsetY = 2;

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#030712";
  ctx.fill();
  ctx.restore();

  if (buffer) {
    try {
      const image = await Canvas.loadImage(buffer);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2 - 2.5, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(size / image.width, size / image.height);
      const drawWidth = image.width * scale;
      const drawHeight = image.height * scale;

      ctx.drawImage(
        image,
        x + (size - drawWidth) / 2,
        y + (size - drawHeight) / 2,
        drawWidth,
        drawHeight
      );
      ctx.restore();
    } catch (e) {
      drawDefaultAvatar(ctx, x, y, size);
    }
  } else {
    drawDefaultAvatar(ctx, x, y, size);
  }

  // Double Cyber Ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 - 2, 0, Math.PI * 2);
  if (isAdmin) {
    const strokeGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    strokeGrad.addColorStop(0, "#FBBF24");
    strokeGrad.addColorStop(0.5, "#F59E0B");
    strokeGrad.addColorStop(1, "#EF4444");
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 3.5;
  } else {
    const strokeGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    strokeGrad.addColorStop(0, "rgba(6, 182, 212, 0.8)");
    strokeGrad.addColorStop(1, "rgba(59, 130, 246, 0.4)");
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 2;
  }
  ctx.stroke();
  ctx.restore();
}


/* =========================================================
 * AVATAR BOX & DRAW
 * ========================================================= */

async function getGroupAvatar(threadInfo) {
  const urls = [
    threadInfo.imageSrc, threadInfo.image, threadInfo.avatar,
    threadInfo.photoUrl, threadInfo.thumbSrc
  ].filter(url => typeof url === "string" && /^https?:\/\//i.test(url));

  for (const url of urls) {
    const buffer = await downloadBuffer(url);
    if (await validImageBuffer(buffer)) return buffer;
  }
  return null;
}

async function drawGroupAvatar(ctx, threadInfo, x, y, size) {
  const buffer = await getGroupAvatar(threadInfo);

  // Glow Hologram tỏa sáng mạnh xung quanh
  ctx.save();
  ctx.shadowColor = "#EC4899";
  ctx.shadowBlur = 35;

  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#0F172A";
  ctx.fill();
  ctx.restore();

  if (buffer) {
    try {
      const image = await Canvas.loadImage(buffer);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2 - 4, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max(size / image.width, size / image.height);
      const width = image.width * scale;
      const height = image.height * scale;

      ctx.drawImage(
        image,
        x + (size - width) / 2,
        y + (size - height) / 2,
        width,
        height
      );
      ctx.restore();
    } catch (e) {
      drawDefaultAvatar(ctx, x, y, size);
    }
  } else {
    drawDefaultAvatar(ctx, x, y, size);
  }

  // Viền Holographic Triple Border
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2);
  const ringGrad = ctx.createLinearGradient(x, y, x + size, y + size);
  ringGrad.addColorStop(0, "#EC4899");
  ringGrad.addColorStop(0.5, "#06B6D4");
  ringGrad.addColorStop(1, "#3B82F6");
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = ringGrad;
  ctx.stroke();
  ctx.restore();
}


/* =========================================================
 * VẼ STATS (Hiệu ứng Neon 3D Box)
 * ========================================================= */

function drawStat(ctx, x, y, number, label) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = `bold 38px "${FONT_BOLD}"`;
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "#06B6D4";
  ctx.shadowBlur = 15;
  ctx.fillText(String(number), x, y - 10);

  ctx.shadowBlur = 0;
  ctx.font = `bold 12px "${FONT_REGULAR}"`;
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(label, x, y + 26);
  ctx.restore();
}


/* =========================================================
 * VẼ TIÊU ĐỀ SECTION
 * ========================================================= */

function drawSectionTitle(ctx, title, count, y) {
  const width = ctx.canvas.width;

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  // Đèn Cyber Indicator 
  const badgeGradient = ctx.createLinearGradient(70, y, 70, y + 26);
  badgeGradient.addColorStop(0, "#EC4899");
  badgeGradient.addColorStop(1, "#818CF8");

  roundedRect(ctx, 70, y - 14, 6, 28, 3);
  ctx.fillStyle = badgeGradient;
  ctx.fill();

  // Tiêu đề
  ctx.font = `bold 24px "${FONT_BOLD}"`;
  ctx.fillStyle = "#F8FAFC";
  ctx.shadowColor = "rgba(236, 72, 153, 0.5)";
  ctx.shadowBlur = 10;
  ctx.fillText(title, 88, y);
  ctx.shadowBlur = 0;

  // Thẻ đếm số lượng
  ctx.font = `bold 14px "${FONT_BOLD}"`;
  const countText = String(count);
  const countWidth = ctx.measureText(countText).width + 24;
  const titleWidth = ctx.measureText(title).width;

  ctx.fillStyle = "rgba(236, 72, 153, 0.15)";
  ctx.strokeStyle = "rgba(236, 72, 153, 0.4)";
  ctx.lineWidth = 1;
  roundedRect(ctx, 100 + titleWidth, y - 12, countWidth, 24, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#F472B6";
  ctx.textAlign = "center";
  ctx.fillText(countText, 100 + titleWidth + countWidth / 2, y);

  // Đường kẻ Gradient Cyber
  const lineGrad = ctx.createLinearGradient(70, y + 28, width - 70, y + 28);
  lineGrad.addColorStop(0, "rgba(236, 72, 153, 0.3)");
  lineGrad.addColorStop(0.3, "rgba(6, 182, 212, 0.2)");
  lineGrad.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.beginPath();
  ctx.moveTo(70, y + 28);
  ctx.lineTo(width - 70, y + 28);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = lineGrad;
  ctx.stroke();

  ctx.restore();
}


/* =========================================================
 * VẼ ADMIN
 * ========================================================= */

function shortenName(ctx, name, maxWidth) {
  name = normalizeName(name);
  if (!name) return "Quản trị viên";
  ctx.font = `bold 14px "${FONT_BOLD}"`;
  if (ctx.measureText(name).width <= maxWidth) return name;

  let result = "";
  for (const char of name) {
    if (ctx.measureText(result + char + "...").width > maxWidth) break;
    result += char;
  }
  return result + "...";
}

async function drawAdmins(ctx, api, admins, startY, width) {
  if (!admins.length) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `18px "${FONT_REGULAR}"`;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillText("Không có quản trị viên", width / 2, startY + 45);
    return 100;
  }

  const avatarSize = 82;
  const cardWidth = 145;
  const cardHeight = 152;
  const gapX = 18;
  const gapY = 18;

  const columns = 9;
  const rows = Math.ceil(admins.length / columns);
  const actualColumns = Math.min(columns, admins.length);

  const totalWidth = actualColumns * cardWidth + (actualColumns - 1) * gapX;
  const startX = (width - totalWidth) / 2;

  for (let i = 0; i < admins.length; i++) {
    const admin = admins[i];
    const row = Math.floor(i / columns);
    const col = i % columns;

    const x = startX + col * (cardWidth + gapX);
    const y = startY + row * (cardHeight + gapY);

    // Thẻ VIP Admin Hologram 3D
    ctx.save();
    ctx.fillStyle = "rgba(245, 158, 11, 0.05)";
    ctx.strokeStyle = "rgba(245, 158, 11, 0.3)";
    ctx.lineWidth = 1;

    roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
    ctx.fill();
    ctx.stroke();

    // Vệt chớp sáng góc thẻ
    const glossGrad = ctx.createLinearGradient(x, y, x + cardWidth, y + cardHeight);
    glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
    glossGrad.addColorStop(0.3, "transparent");
    ctx.fillStyle = glossGrad;
    roundedRect(ctx, x, y, cardWidth, cardHeight, 18);
    ctx.fill();
    ctx.restore();

    // Avatar
    await drawAvatar(
      ctx, api, admin,
      x + (cardWidth - avatarSize) / 2,
      y + 12,
      avatarSize,
      true
    );

    // Huy hiệu ADMIN Cyber Gold
    ctx.save();
    const badgeW = 56;
    const badgeH = 18;
    const badgeX = x + (cardWidth - badgeW) / 2;
    const badgeY = y + 84;

    const bgGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
    bgGrad.addColorStop(0, "#F59E0B");
    bgGrad.addColorStop(1, "#EF4444");

    roundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 9);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.font = `bold 10px "${FONT_BOLD}"`;
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ADMIN", x + cardWidth / 2, badgeY + badgeH / 2 + 0.5);
    ctx.restore();

    // Tên
    const name = shortenName(ctx, admin.name, cardWidth - 14);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 14px "${FONT_BOLD}"`;
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText(name, x + cardWidth / 2, y + 128);
    ctx.restore();
  }

  return rows * (cardHeight + gapY);
}


/* =========================================================
 * VẼ MEMBER
 * ========================================================= */

async function drawMembers(ctx, api, members, startY, width) {
  if (!members.length) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `18px "${FONT_REGULAR}"`;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillText("Không có thành viên thường", width / 2, startY + 40);
    return 90;
  }

  const avatarSize = 68;
  const gapX = 24;
  const gapY = 20;

  const columns = 15;
  const rows = Math.ceil(members.length / columns);
  const actualColumns = Math.min(columns, members.length);

  const totalWidth = actualColumns * avatarSize + (actualColumns - 1) * gapX;
  const startX = (width - totalWidth) / 2;

  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    const row = Math.floor(i / columns);
    const col = i % columns;

    const x = startX + col * (avatarSize + gapX);
    const y = startY + row * (avatarSize + gapY);

    await drawAvatar(ctx, api, member, x, y, avatarSize, false);
  }

  return rows * (avatarSize + gapY);
}


/* =========================================================
 * MAIN FUNCTION
 * ========================================================= */

module.exports.run = async function ({ event, api }) {
  const threadID = event.threadID;
  const messageID = event.messageID;
  let filePath = null;

  try {
    const threadInfo = await api.getThreadInfo(threadID);
    if (!threadInfo) throw new Error("Không lấy được thông tin nhóm");

    const participantIDs = Array.isArray(threadInfo.participantIDs) ? threadInfo.participantIDs : [];
    const adminIDs = Array.isArray(threadInfo.adminIDs) ? threadInfo.adminIDs : [];
    const userInfo = Array.isArray(threadInfo.userInfo) ? threadInfo.userInfo : [];

    const groupName = getGroupName(threadInfo);

    const adminSet = new Set();
    for (const item of adminIDs) {
      const id = typeof item === "object" ? item.id : item;
      if (id !== undefined && id !== null) adminSet.add(String(id));
    }

    const userMap = new Map();
    for (const user of userInfo) {
      if (!user || !user.id) continue;
      const id = String(user.id);
      userMap.set(id, {
        id,
        name: normalizeName(user.name) || "Facebook User",
        thumbSrc: user.thumbSrc,
        avatarUrl: user.avatarUrl,
        profilePic: user.profilePic,
        photoUrl: user.photoUrl,
        avatar: user.avatar,
        picture: user.picture,
        image: user.image
      });
    }

    for (const rawID of participantIDs) {
      const id = String(rawID);
      if (!userMap.has(id)) {
        userMap.set(id, { id, name: "Facebook User" });
      }
    }

    const allUsers = Array.from(userMap.values());
    const admins = allUsers.filter(user => adminSet.has(String(user.id)));
    const members = allUsers.filter(user => !adminSet.has(String(user.id)));

    /* KÍCH THƯỚC CANVAS */
    const WIDTH = 1600;
    const HEADER_HEIGHT = 320;

    const adminRows = Math.max(1, Math.ceil(admins.length / 9));
    const memberRows = Math.max(1, Math.ceil(members.length / 15));

    const ADMIN_HEIGHT = Math.max(120, adminRows * 170 + 45);
    const MEMBER_HEIGHT = Math.max(110, memberRows * 88 + 50);

    const HEIGHT = HEADER_HEIGHT + ADMIN_HEIGHT + MEMBER_HEIGHT + 70;

    const canvas = Canvas.createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");

    /* =====================================================
     * BACKGROUND CYBERPUNK 3D HOLOGRAPHIC
     * ===================================================== */

    const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    bg.addColorStop(0, "#030712");
    bg.addColorStop(0.5, "#0B0F19");
    bg.addColorStop(1, "#02040A");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Lưới Cyber Mesh Grid
    ctx.save();
    ctx.strokeStyle = "rgba(6, 182, 212, 0.04)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let gx = 0; gx < WIDTH; gx += gridSize) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, HEIGHT);
      ctx.stroke();
    }
    for (let gy = 0; gy < HEIGHT; gy += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(WIDTH, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Các cụm ánh sáng Neon đa tầng (Multiple Nebula Glows)
    const glow1 = ctx.createRadialGradient(250, 120, 10, 250, 120, 550);
    glow1.addColorStop(0, "rgba(236, 72, 153, 0.28)");
    glow1.addColorStop(1, "transparent");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow2 = ctx.createRadialGradient(WIDTH - 250, 180, 10, WIDTH - 250, 180, 600);
    glow2.addColorStop(0, "rgba(6, 182, 212, 0.25)");
    glow2.addColorStop(1, "transparent");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow3 = ctx.createRadialGradient(WIDTH / 2, HEIGHT - 150, 10, WIDTH / 2, HEIGHT - 150, 650);
    glow3.addColorStop(0, "rgba(99, 102, 241, 0.2)");
    glow3.addColorStop(1, "transparent");
    ctx.fillStyle = glow3;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    /* =====================================================
     * HEADER CARD (Holographic Glass)
     * ===================================================== */

    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;

    roundedRect(ctx, 50, 35, WIDTH - 100, 245, 28);
    ctx.fill();
    ctx.stroke();

    // Vệt sáng Hologram góc trên
    const topGlow = ctx.createLinearGradient(50, 35, WIDTH - 50, 35);
    topGlow.addColorStop(0, "rgba(236, 72, 153, 0.5)");
    topGlow.addColorStop(0.5, "rgba(6, 182, 212, 0.5)");
    topGlow.addColorStop(1, "rgba(59, 130, 246, 0.5)");
    ctx.strokeStyle = topGlow;
    ctx.lineWidth = 2;
    roundedRect(ctx, 50, 35, WIDTH - 100, 245, 28);
    ctx.stroke();
    ctx.restore();

    /* Avatar Box */
    const GROUP_AVATAR_SIZE = 140;
    const GROUP_AVATAR_X = 85;
    const GROUP_AVATAR_Y = 88;

    await drawGroupAvatar(ctx, threadInfo, GROUP_AVATAR_X, GROUP_AVATAR_Y, GROUP_AVATAR_SIZE);

    /* Tên Nhóm */
    const NAME_X = 260;
    const NAME_MAX_WIDTH = WIDTH - NAME_X - 70;

    const title = wrapGroupName(ctx, groupName, NAME_MAX_WIDTH, 60, 30);

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `bold ${title.size}px "${FONT_BOLD}"`;
    ctx.fillStyle = "#FFFFFF";

    if (title.lines.length === 1) {
      ctx.fillText(title.lines[0], NAME_X, 110);
    } else {
      const lineHeight = title.size + 8;
      const firstY = 98 - ((title.lines.length - 1) * lineHeight) / 2;
      for (let i = 0; i < title.lines.length; i++) {
        ctx.fillText(title.lines[i], NAME_X, firstY + i * lineHeight);
      }
    }

    // Subtitle Cyber Text
    ctx.font = `bold 13px "${FONT_REGULAR}"`;
    ctx.fillStyle = "#06B6D4";
    ctx.fillText("HOLOGRAPHIC COMMUNITY DATA", NAME_X, 175);

    /* Thẻ thống kê (Stats Box 3D) */
    const statWidth = 240;
    const statHeight = 75;
    const statY = 180;
    const statPositions = [700, 990, 1280];

    const statsData = [
      { number: admins.length, label: "QUẢN TRỊ VIÊN" },
      { number: participantIDs.length, label: "THÀNH VIÊN" },
      { number: allUsers.length, label: "ĐÃ HIỂN THỊ" }
    ];

    for (let i = 0; i < 3; i++) {
      const posX = statPositions[i];
      ctx.save();
      ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      roundedRect(ctx, posX - statWidth / 2, statY - 25, statWidth, statHeight, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawStat(ctx, posX, statY + 5, statsData[i].number, statsData[i].label);
    }

    /* =====================================================
     * SECTIONS
     * ===================================================== */

    let currentY = HEADER_HEIGHT;

    // Quản trị viên
    drawSectionTitle(ctx, "QUẢN TRỊ VIÊN", admins.length, currentY);
    currentY += 60;
    await drawAdmins(ctx, api, admins, currentY, WIDTH);
    currentY += ADMIN_HEIGHT;

    // Thành viên
    drawSectionTitle(ctx, "THÀNH VIÊN", members.length, currentY);
    currentY += 60;
    await drawMembers(ctx, api, members, currentY, WIDTH);

    /* =====================================================
     * FOOTER
     * ===================================================== */

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 13px "${FONT_REGULAR}"`;
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillText("SYSTEM DESIGNED BY HUNGPARD", WIDTH / 2, HEIGHT - 22);
    ctx.restore();

    /* =====================================================
     * SAVE & SEND
     * ===================================================== */

    const cacheDir = __dirname + "/cache";
    await fs.ensureDir(cacheDir);

    filePath = cacheDir + `/taoanhbox_${threadID}_${Date.now()}.png`;

    fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

    return api.sendMessage(
      {
        body:
          `THÔNG TIN NHÓM\n` +
          `━━━━━━━━━━━━━━━━\n` +
          `Tên nhóm: ${groupName}\n` +
          `Quản trị viên: ${admins.length}\n` +
          `Thành viên: ${participantIDs.length}\n` +
          `Đã hiển thị: ${allUsers.length}`,
        attachment: fs.createReadStream(filePath)
      },
      threadID,
      (error) => {
        try {
          if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (e) {}
        if (error) console.error("[TAOANHBOX SEND ERROR]", error);
      },
      messageID
    );

  } catch (error) {
    console.error("[TAOANHBOX ERROR]", error);
    try {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {}

    return api.sendMessage(
      "Không thể tạo ảnh nhóm.\nLỗi: " + error.message,
      threadID,
      messageID
    );
  }
};