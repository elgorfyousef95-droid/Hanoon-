
/* =========================================
   HANOON WORLD
   NOTIFICATIONS PAGE
   Verified Admin Sender
========================================= */

import { supabase } from "./supabase.js";

import {
  initializeNotificationCore,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  openNotification as openCoreNotification
} from "./notification-core.js";

/* PAGE ELEMENTS */
const list = document.getElementById("noticeList");
const empty = document.getElementById("emptyState");
const allCount = document.getElementById("allCount");
const unreadCount = document.getElementById("unreadCount");
const readCount = document.getElementById("readCount");
const connection = document.getElementById("connection");
const readAllButton = document.getElementById("readAll");

let notifications = [];
let currentFilter = "all";
let loading = false;

/* VERIFIED ADMIN SENDER STYLE */
const adminSenderStyle = document.createElement("style");
adminSenderStyle.textContent = `
.admin-sender{
  display:flex;
  align-items:center;
  gap:8px;
  margin:0 0 7px;
  min-width:0;
}
.admin-sender-avatar{
  width:30px;
  height:30px;
  flex:none;
  border-radius:50%;
  object-fit:cover;
  border:2px solid #a58aff;
  background:#28203f;
}
.admin-sender-name{
  font-size:11px;
  font-weight:900;
  color:#e6dcff;
}
.admin-verified{
  display:inline-grid;
  place-items:center;
  width:15px;
  height:15px;
  margin-right:3px;
  vertical-align:middle;
  border-radius:50%;
  background:#398ff0;
  color:#fff;
  font:900 10px Arial;
  box-shadow:0 0 9px #398ff055;
}
.admin-sender-caption{
  font-size:8px;
  color:#9d91b7;
}
`;
adminSenderStyle.textContent += "\n.notice{isolation:isolate;overflow:hidden;min-height:108px;padding:17px 18px;border-radius:22px;background:linear-gradient(125deg,rgba(28,27,49,.98),rgba(17,22,39,.98));border:1px solid rgba(255,255,255,.075);box-shadow:0 12px 30px rgba(0,0,0,.2);transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease}\n.notice:before{content:\"\";position:absolute;inset:0 auto 0 0;width:1px;background:linear-gradient(180deg,transparent,rgba(177,151,255,.3),transparent);pointer-events:none}\n.notice:hover{transform:translateY(-3px);border-color:rgba(177,151,255,.34);box-shadow:0 18px 38px rgba(0,0,0,.28),0 0 0 1px rgba(164,137,255,.07)}\n.notice.unread{border-color:rgba(168,139,255,.3);background:linear-gradient(115deg,rgba(47,37,78,.97),rgba(18,25,44,.99));box-shadow:0 12px 32px rgba(62,42,120,.17)}\n.notice.unread:after{right:auto;left:0;top:18px;bottom:18px;width:3px;background:linear-gradient(180deg,#75e0d4,#a88cff);box-shadow:0 0 14px rgba(168,140,255,.4)}\n.notice-visual{position:relative;width:54px;height:54px;display:grid;place-items:center;flex:none}\n.notice-avatar{width:52px;height:52px;border-radius:18px;object-fit:cover;border:1px solid rgba(255,255,255,.2);background:linear-gradient(145deg,#41346b,#1b5260);box-shadow:0 7px 18px rgba(0,0,0,.25)}\n.notice-avatar-fallback{width:52px;height:52px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(145deg,rgba(164,137,255,.24),rgba(74,190,183,.13));border:1px solid rgba(190,170,255,.25);box-shadow:inset 0 1px rgba(255,255,255,.12),0 7px 18px rgba(0,0,0,.22)}\n.notice-avatar-fallback svg{width:24px;height:24px;stroke:#d6caff;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}\n.notice-kind{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;margin-right:2px;border-radius:20px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.07);font-size:8px;font-weight:800;color:#bdb4d7}\n.notice-heading{gap:7px}\n.notice-content p{font-size:11px;line-height:1.85;color:#c4bfd2;margin-top:5px}\n.notice-time{font-size:9px;color:#9c95b3}\n.notice-arrow{opacity:.65}\n.admin-sender{margin-bottom:8px}\n@media(max-width:650px){.notice{min-height:96px;padding:13px 12px;border-radius:18px}.notice-visual{width:44px;height:44px}.notice-avatar,.notice-avatar-fallback{width:43px;height:43px;border-radius:14px}.notice-avatar-fallback svg{width:20px;height:20px}.notice-content p{font-size:10px}}\n\n\n.notice[data-type=\"message\"] .notice-kind{color:#86e5dc;background:rgba(73,196,184,.09);border-color:rgba(73,196,184,.18)}\n.notice[data-type=\"gift\"] .notice-kind{color:#f4d18b;background:rgba(238,190,95,.09);border-color:rgba(238,190,95,.18)}\n.notice[data-type=\"wallet\"] .notice-kind{color:#a8d8ff;background:rgba(90,165,231,.09);border-color:rgba(90,165,231,.18)}\n.notice[data-type=\"call\"] .notice-kind{color:#a8b9ff;background:rgba(111,133,242,.1);border-color:rgba(111,133,242,.2)}\n.notice[data-type=\"room\"] .notice-kind{color:#d8aaff;background:rgba(175,111,232,.1);border-color:rgba(175,111,232,.2)}\n.notice[data-type=\"friend\"] .notice-kind,.notice[data-type=\"follow\"] .notice-kind{color:#9fc2ff;background:rgba(100,151,235,.1);border-color:rgba(100,151,235,.2)}\n.notice[data-type=\"game\"] .notice-kind{color:#ffb9a1;background:rgba(235,131,96,.1);border-color:rgba(235,131,96,.2)}\n.notice[data-type=\"admin\"] .notice-kind{color:#f1d18a;background:rgba(223,179,91,.1);border-color:rgba(223,179,91,.2)}\n.notice-type-mark{position:absolute;right:-3px;bottom:-3px;width:22px;height:22px;border-radius:8px;display:grid;place-items:center;background:#19172b;border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 10px #0008}\n.notice-type-mark svg{width:13px;height:13px;stroke:#cbbcff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n.notice[data-type=\"message\"] .notice-type-mark svg{stroke:#75ded2}\n.notice[data-type=\"gift\"] .notice-type-mark svg{stroke:#f1cb7b}\n.notice[data-type=\"wallet\"] .notice-type-mark svg{stroke:#9bcfff}\n.notice-count{display:inline-flex;align-items:center;padding:3px 8px;border-radius:20px;background:rgba(95,214,197,.12);border:1px solid rgba(95,214,197,.2);color:#8fe6db;font-size:8px;font-weight:900}\n ";
adminSenderStyle.textContent += "\n.notice-quick-reply{display:flex;gap:7px;margin-top:11px;position:relative;z-index:2}.notice-quick-reply input{flex:1;min-width:0;height:37px;padding:0 11px;border:1px solid #b9a7ef35;border-radius:11px;background:#ffffff0b;color:#fff;font:11px Cairo,sans-serif;outline:0}.notice-quick-reply button{height:37px;padding:0 14px;border:0;border-radius:11px;background:linear-gradient(135deg,#9b7bea,#6650c8);color:#fff;font:800 10px Cairo,sans-serif}.notice-quick-reply button:disabled{opacity:.5}\n";
document.head.appendChild(adminSenderStyle);

/* ICONS */
const icons = {
  message: '<svg viewBox="0 0 24 24"><path d="M4 5h16v12H8l-4 3V5Z"/><path d="M8 10h8M8 13h5"/></svg>',
  friend: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.8 2.8-5.7 6.5-5.7 2 0 3.5.6 4.6 1.7"/><path d="M18 11v7M14.5 14.5h7"/></svg>',
  room: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M8 10h8M8 14h5"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><path d="M3 10h18v11H3zM2 6h20v4H2zM12 6v15"/><path d="M12 6H8a2 2 0 1 1 2-2c0 1.1 2 2 2 2Zm0 0h4a2 2 0 1 0-2-2c0 1.1-2 2-2 2Z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 14h2"/></svg>',
  system: '<svg viewBox="0 0 24 24"><path d="M12 3 14 5.5l3.2-.2.8 3 2.7 1.7-1 3 1 3-2.7 1.7-.8 3-3.2-.2L12 21l-2-2.5-3.2.2-.8-3-2.7-1.7-1-3 1-3 2.7-1.7.8-3 3.2.2L12 3Z"/><path d="m9 12 2 2 4-4"/></svg>',
  call: '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2Z"/></svg>',
  follow: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 3-6 7-6s6 2 7 6M19 8v6M16 11h6"/></svg>',
  profile_visit: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  admin: '<svg viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3 8-8 10-5-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
  game: '<svg viewBox="0 0 24 24"><path d="M6 8h12a4 4 0 0 1 4 4v4a2 2 0 0 1-3 2l-3-3H8l-3 3a2 2 0 0 1-3-2v-4a4 4 0 0 1 4-4Z"/><path d="M8 11v4M6 13h4M16 12h.01M19 14h.01"/></svg>',
  comment: '<svg viewBox="0 0 24 24"><path d="M4 5h16v12H8l-4 3V5Z"/><path d="M8 10h8M8 13h5"/></svg>',
  like: '<svg viewBox="0 0 24 24"><path d="M20.5 8.5c0 5-8.5 11-8.5 11s-8.5-6-8.5-11a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2Z"/></svg>'
};

/* HELPERS */
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function setStatus(message, title = "حالة مركز الإشعارات:") {
  if (!connection) return;

  connection.replaceChildren();

  const strong = document.createElement("strong");
  strong.textContent = title;

  connection.append(
    strong,
    document.createTextNode(" " + message)
  );
}

/* VERIFIED ADMIN IDENTITY */
function getAdminSenderMarkup(item) {
  const metadata =
    item?.metadata && typeof item.metadata === "object"
      ? item.metadata
      : {};

  const isAdminNotice =
    item?.type === "admin" ||
    metadata.source === "admin_panel";

  if (!isAdminNotice) return "";

  const senderName = escapeHTML(
    metadata.sender_name || "إدارة Lames"
  );

  const verified = metadata.sender_verified === true;

  const avatarPath =
    typeof metadata.sender_avatar_path === "string"
      ? metadata.sender_avatar_path.trim()
      : "";

  let avatarMarkup = "";

  if (avatarPath) {
    const avatarUrl = supabase.storage
      .from("avatars")
      .getPublicUrl(avatarPath).data.publicUrl;

    avatarMarkup = `
      <img
        class="admin-sender-avatar"
        src="${escapeHTML(avatarUrl)}"
        alt="صورة مرسل الإشعار"
        loading="lazy"
        referrerpolicy="no-referrer"
      >
    `;
  } else {
    avatarMarkup = `
      <span class="admin-sender-avatar"></span>
    `;
  }

  return `
    <div class="admin-sender">
      ${avatarMarkup}

      <span class="admin-sender-name">
        ${senderName}

        ${
          verified
            ? '<i class="admin-verified" title="حساب موثّق" aria-label="حساب موثّق">✓</i>'
            : ""
        }
      </span>

      <span class="admin-sender-caption">
        المرسل الرسمي
      </span>
    </div>
  `;
}

/* COUNTERS */
function updateCounters() {
  const unread = notifications.filter(
    item => !item.is_read
  ).length;

  const total = notifications.length;
  const read = total - unread;

  if (allCount) allCount.textContent = total;
  if (unreadCount) unreadCount.textContent = unread;
  if (readCount) readCount.textContent = read;

  if (readAllButton) {
    readAllButton.disabled = unread === 0;
    readAllButton.style.opacity =
      unread === 0 ? ".55" : "1";
  }
}

/* FILTERING */
function getFilteredNotifications() {
  return notifications.filter(item => {
    if (currentFilter === "all") return true;

    if (currentFilter === "system") {
      return [
        "system",
        "admin",
        "call",
        "follow",
        "profile_visit",
        "game",
        "comment",
        "like"
      ].includes(item.type);
    }

    return item.type === currentFilter;
  });
}


function getNoticeVisualMarkup(item, type) {
  const metadata = item?.metadata && typeof item.metadata === "object" ? item.metadata : {};
  const avatarPath = typeof metadata.sender_avatar_path === "string" ? metadata.sender_avatar_path.trim() : "";
  const rawUrl = metadata.sender_avatar_url || metadata.avatar_url || metadata.actor_avatar_url || "";
  let avatarUrl = "";
  if (avatarPath) {
    avatarUrl = supabase.storage.from("avatars").getPublicUrl(avatarPath).data.publicUrl || "";
  } else if (typeof rawUrl === "string" && /^https:\/\//i.test(rawUrl)) {
    avatarUrl = rawUrl;
  }
  if (avatarUrl) {
    return '<img class="notice-avatar" src="' + escapeHTML(avatarUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'notice-avatar-fallback\',innerHTML:' + JSON.stringify(icons[type] || icons.system) + '}))">';
  }
  return '<span class="notice-avatar-fallback">' + (icons[type] || icons.system) + '</span>';
}

function getNoticeTypeLabel(type) {
  return ({
    message: "رسالة", friend: "الأصدقاء", room: "الغرف والدعوات",
    gift: "هدية", wallet: "المحفظة", call: "مكالمة",
    follow: "متابعة", profile_visit: "زيارة الملف",
    game: "الألعاب", comment: "تعليق", like: "تفاعل",
    admin: "إدارة Lames", system: "النظام"
  })[type] || "تحديث";
}

/* GROUP RECENT MESSAGES WITHOUT MERGING DATABASE RECORDS */
function getDisplayNotifications(items) {
  const output = [];
  const messageGroups = new Map();
  const windowMs = 4 * 60 * 1000;

  for (const item of items) {
    const timestamp = new Date(item.created_at || 0).getTime();
    const canGroup = item.type === "message" &&
      !item.is_read &&
      item.actor_id &&
      item.target_id;

    if (!canGroup || !Number.isFinite(timestamp)) {
      output.push({ item, groupedItems: [item] });
      continue;
    }

    const key = String(item.actor_id) + ":" + String(item.target_id);
    const candidates = messageGroups.get(key) || [];
    let group = candidates.find(candidate =>
      Math.abs(candidate.timestamp - timestamp) <= windowMs
    );

    if (!group) {
      group = { item, groupedItems: [item], timestamp };
      candidates.push(group);
      messageGroups.set(key, candidates);
      output.push(group);
    } else {
      group.groupedItems.push(item);
      if (timestamp > group.timestamp) {
        group.item = item;
        group.timestamp = timestamp;
      }
    }
  }

  return output;
}

/* RENDER */
function render() {
  if (!list || !empty) return;

  updateCounters();

  const filtered = getFilteredNotifications();
  const displayItems = getDisplayNotifications(filtered);

  list.innerHTML = displayItems.map(display => {
    const item = display.item;
    const groupedItems = display.groupedItems || [item];
    const groupedCount = groupedItems.length;
    const type = icons[item.type]
      ? item.type
      : "system";

    const title = escapeHTML(
      item.title || "إشعار جديد"
    );

    const body = escapeHTML(
      groupedCount > 1
        ? (item.body || "") + " — و" + (groupedCount - 1) + " رسائل أخرى"
        : (item.body || "")
    );

    const groupIds = escapeHTML(groupedItems.map(note => note.id).join(","));

    const time = escapeHTML(
      formatTime(item.created_at)
    );

    return `
      <article
        class="notice ${item.is_read ? "" : "unread"}"
        data-id="${escapeHTML(item.id)}"
        data-group-ids="${groupIds}"
        data-type="${escapeHTML(type)}"
        tabindex="0"
        role="button"
        aria-label="${title}"
      >
        <div class="notice-visual">
          ${getNoticeVisualMarkup(item, type)}
          <span class="notice-type-mark" aria-hidden="true">${icons[type] || icons.system}</span>
        </div>

        <div class="notice-content">

          ${getAdminSenderMarkup(item)}

          <div class="notice-heading">
            <strong>${title}</strong>
            <span class="notice-kind">${escapeHTML(getNoticeTypeLabel(item.type))}</span>
            ${groupedCount > 1 ? '<span class="notice-count">' + groupedCount + ' رسائل</span>' : ""}
            ${
              item.is_read
                ? ""
                : '<span class="new-label">جديد</span>'
            }
          </div>

          <p>${body}</p>
          ${item.type === "message" && (item.metadata?.conversation_id || item.target_id) ? `
            <div class="notice-quick-reply" data-quick-reply="${escapeHTML(item.id)}">
              <input type="text" maxlength="2000" placeholder="اكتب ردًا سريعًا..." aria-label="اكتب ردًا سريعًا">
              <button type="button" data-send-reply="${escapeHTML(item.id)}">إرسال</button>
            </div>` : ""}
        </div>

        <time class="notice-time">
          ${time}
        </time>

        <span class="notice-arrow">
          <svg viewBox="0 0 24 24">
            <path d="m9 18 6-6-6-6"/>
          </svg>
        </span>
      </article>
    `;
  }).join("");

  empty.classList.toggle(
    "show",
    filtered.length === 0
  );

  list.style.display =
    filtered.length ? "grid" : "none";
}

/* LOAD NOTIFICATIONS */
async function loadNotifications() {
  if (loading) return;

  loading = true;

  try {
    notifications = await getNotifications();
    render();

    setStatus(
      notifications.length
        ? "متصل بقاعدة البيانات ويتم عرض إشعارات حسابك."
        : "لا توجد إشعارات جديدة في حسابك."
    );

  } catch (error) {
    console.error("HANOON notifications load:", error);

    setStatus(
      "تعذر تحميل الإشعارات. حاول تحديث الصفحة."
    );

  } finally {
    loading = false;
  }
}

/* MARK ONE AS READ */
async function markAsRead(id) {
  try {
    const success = await markNotificationRead(id);

    if (!success) return false;

    notifications = notifications.map(item =>
      item.id === id
        ? { ...item, is_read: true }
        : item
    );

    render();
    return true;

  } catch (error) {
    console.error("HANOON mark as read:", error);

    setStatus(
      "لم نتمكن من تحديث حالة القراءة."
    );

    return false;
  }
}

/* MARK ALL AS READ */
async function markAllAsRead() {
  if (!readAllButton) return;

  const unread = notifications.filter(
    item => !item.is_read
  );

  if (!unread.length) return;

  readAllButton.disabled = true;

  try {
    await markAllNotificationsRead();

    notifications = notifications.map(item => ({
      ...item,
      is_read: true
    }));

    render();

    setStatus(
      "تم تحديد جميع الإشعارات كمقروءة."
    );

  } catch (error) {
    console.error("HANOON mark all:", error);

    setStatus(
      "تعذر تحديد الإشعارات كمقروءة."
    );

    updateCounters();
  }
}

/* OPEN NOTIFICATION */
async function openNotification(item) {
  if (!item) return;

  try {
    await openCoreNotification(item);

  } catch (error) {
    console.error("HANOON open notification:", error);

    setStatus(
      "تعذر فتح الإشعار. حاول مرة أخرى."
    );
  }
}

/* REALTIME EVENTS */
async function handleCoreEvent(event, payload) {
  if (event === "connection") {
    const status = payload?.status;

    if (status === "SUBSCRIBED") {
      setStatus(
        "تم الاتصال بالتحديثات الفورية."
      );
    }

    if (
      status === "CHANNEL_ERROR" ||
      status === "TIMED_OUT"
    ) {
      setStatus(
        "التحديث الفوري غير متاح حاليًا."
      );
    }

    return;
  }

  await loadNotifications();
}

/* FILTER BUTTONS */
document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.toggle(
        "active",
        item === button
      );
    });

    currentFilter = button.dataset.filter || "all";
    render();
  });
});

/* READ ALL */
readAllButton?.addEventListener(
  "click",
  markAllAsRead
);

/* QUICK REPLY FROM AN INTERNAL MESSAGE NOTIFICATION */
list?.addEventListener("click", async event => {
  const button = event.target.closest("[data-send-reply]");
  if (!button) return;
  event.preventDefault(); event.stopPropagation();
  const id = button.dataset.sendReply;
  const item = notifications.find(note => note.id === id);
  const wrap = button.closest(".notice-quick-reply");
  const input = wrap?.querySelector("input");
  const body = input?.value.trim();
  const conversationId = item?.metadata?.conversation_id || item?.target_id;
  if (!item || item.type !== "message" || !conversationId || !body) return;
  button.disabled = true;
  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!authData.user) throw new Error("سجّل الدخول أولًا.");
    const { error } = await supabase.from("messages").insert({conversation_id:conversationId,sender_id:authData.user.id,body,message_type:"text"});
    if (error) throw error;
    await markNotificationRead(id);
    notifications = notifications.map(note => note.id === id ? {...note,is_read:true} : note);
    render(); setStatus("تم إرسال ردك من الإشعار.");
  } catch (error) {
    console.error("Lames quick notification reply:", error);
    button.disabled = false; setStatus(error?.message || "تعذر إرسال الرد.");
  }
});

/* OPEN BY CLICK */
list?.addEventListener("click", async event => {
  if (event.target.closest("[data-send-reply]")) return;
  const card = event.target.closest(".notice");
  if (!card) return;

  const item = notifications.find(
    note => note.id === card.dataset.id
  );

  if (item) {
    const groupedIds = (card.dataset.groupIds || "").split(",").filter(Boolean);
    if (groupedIds.length > 1) {
      await Promise.all(groupedIds.map(id => markAsRead(id)));
    }
    await openNotification(item);
  }
});

/* OPEN BY KEYBOARD */
list?.addEventListener("keydown", async event => {
  if (
    event.key !== "Enter" &&
    event.key !== " "
  ) {
    return;
  }

  const card = event.target.closest(".notice");
  if (!card) return;

  event.preventDefault();

  const item = notifications.find(
    note => note.id === card.dataset.id
  );

  if (item) {
    const groupedIds = (card.dataset.groupIds || "").split(",").filter(Boolean);
    if (groupedIds.length > 1) {
      await Promise.all(groupedIds.map(id => markAsRead(id)));
    }
    await openNotification(item);
  }
});

/* START PAGE */
async function startNotificationsPage() {
  try {
    setStatus("جارٍ الاتصال بمركز الإشعارات...");

    const result = await initializeNotificationCore(
      handleCoreEvent
    );

    if (!result.user) {
      notifications = [];
      render();

      setStatus(
        "سجّل دخولك أولًا لعرض إشعارات حسابك.",
        "يلزم تسجيل الدخول:"
      );

      return;
    }

    notifications = result.notifications || [];
    render();

    setStatus(
      "تم تحميل إشعارات حسابك بنجاح."
    );

  } catch (error) {
    console.error(
      "HANOON notification core:",
      error
    );

    setStatus(
      "تعذر الاتصال بمركز الإشعارات. تحقق من الإنترنت."
    );
  }
}



/* =========================================
   DEVICE PUSH NOTIFICATIONS
========================================= */
const pushToggle = document.getElementById("pushToggle");
const pushStatus = document.getElementById("pushStatus");
const PUSH_FUNCTION_URL = "https://gjtgvczvclfwvlvcquxh.supabase.co/functions/v1/lames-push";
const PUSH_PUBLIC_KEY = "sb_publishable_4DVTUZ-xTlqU2GpFvpb7lw_g-Kxomd4";

function setPushStatus(message, error = false) {
  if (!pushStatus) return;
  pushStatus.textContent = message;
  pushStatus.style.color = error ? "#ff9da9" : "#9ddbd1";
}

function base64UrlToBytes(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

async function pushRequest(action, body = null, method = "POST") {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  const headers = { "apikey": PUSH_PUBLIC_KEY };
  if (token) headers.Authorization = "Bearer " + token;
  if (method === "POST") headers["Content-Type"] = "application/json";

  const response = await fetch(PUSH_FUNCTION_URL, {
    method,
    headers,
    ...(method === "POST" ? { body: JSON.stringify(body || { action }) } : {})
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "تعذر الاتصال بخدمة الإشعارات.");
  return result;
}

async function ensurePushServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("متصفحك لا يدعم Service Worker.");
  }
  if (!("PushManager" in window) || !("Notification" in window)) {
    throw new Error("المتصفح أو نسخة التطبيق الحالية لا تدعم Web Push. افتح Lames من Chrome وثبّته من قائمة المتصفح.");
  }
  const registration = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none"
  });
  await navigator.serviceWorker.ready;
  if (!registration.active && !registration.waiting) {
    throw new Error("خدمة الإشعارات لم تكتمل تهيئتها. حدّث الصفحة وحاول مجددًا.");
  }
  return registration;
}

async function refreshPushState() {
  if (!pushToggle || !pushStatus) return;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    pushToggle.disabled = true;
    setPushStatus("هذا المتصفح أو غلاف التطبيق لا يدعم Web Push. افتح الموقع مباشرة في Chrome.", true);
    return;
  }
  try {
    const registration = await ensurePushServiceWorker();
    const subscription = await registration.pushManager.getSubscription();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (subscription && sessionData.session?.user && Notification.permission === "granted") {
      // Always repair the server-side device link when the page opens.
      await pushRequest("register", {
        action: "register",
        subscription: subscription.toJSON()
      });
      pushToggle.textContent = "إيقاف إشعارات هذا الجهاز";
      setPushStatus("هذا الجهاز مربوط بحسابك وجاهز لاستقبال التنبيهات.");
    } else if (subscription) {
      pushToggle.textContent = "إعادة ربط إشعارات الجهاز";
      setPushStatus("يوجد اشتراك على المتصفح؛ سجّل الدخول لإكمال ربطه بحسابك.");
    } else {
      pushToggle.textContent = "تفعيل إشعارات الجهاز";
      setPushStatus(Notification.permission === "denied"
        ? "الإذن محظور من إعدادات Android أو Chrome. اسمح بالإشعارات ثم أعد المحاولة."
        : "هذا الجهاز غير مسجل لاستقبال التنبيهات.");
    }
  } catch (error) {
    console.error("Lames push status:", error);
    setPushStatus(error?.message || "تعذر فحص حالة الإشعارات.", true);
  }
}

async function toggleDevicePush() {
  if (!pushToggle) return;
  pushToggle.disabled = true;
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session?.user) throw new Error("سجّل الدخول أولًا لتفعيل إشعارات حسابك.");

    const registration = await ensurePushServiceWorker();
    let subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await pushRequest("remove", { action: "remove", endpoint: subscription.endpoint });
      await subscription.unsubscribe();
      setPushStatus("تم إيقاف إشعارات هذا الجهاز.");
      pushToggle.textContent = "تفعيل إشعارات الجهاز";
      return;
    }

    if (Notification.permission !== "granted") {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("لم يتم السماح بإشعارات الجهاز.");
    }

    setPushStatus("جارٍ تجهيز اشتراك الإشعارات...");
    const config = await pushRequest("public-key", null, "GET");
    if (!config.publicKey) throw new Error("مفتاح الإشعارات غير متاح.");
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(config.publicKey)
    });

    await pushRequest("register", {
      action: "register",
      subscription: subscription.toJSON()
    });
    pushToggle.textContent = "إيقاف إشعارات هذا الجهاز";
    setPushStatus("تم ربط هذا الجهاز بحسابك. جارٍ اختبار ظهور التنبيه...");
    // A local display test separates Android/Chrome permission issues from server delivery.
    try {
      await registration.showNotification("تم تفعيل إشعارات Lames", {
        body: "هذا الجهاز جاهز لاستقبال إشعارات الرسائل وباقي تحديثات المنصة.",
        icon: "/lames-pwa.svg",
        badge: "/lames-pwa.svg",
        tag: "lames-local-activation-test",
        data: { url: "/notifications.html" }
      });
      setPushStatus("تم ربط الجهاز وظهر اختبار الإشعار المحلي.");
    } catch (displayError) {
      console.warn("Local notification display test failed:", displayError);
      setPushStatus("تم ربط الجهاز، لكن النظام منع عرض التنبيه. راجع إذن إشعارات Chrome وإعدادات Android.", true);
    }
  } catch (error) {
    console.error("Lames push activation:", error);
    setPushStatus(error?.message || "تعذر تفعيل إشعارات الجهاز.", true);
  } finally {
    pushToggle.disabled = false;
    await refreshPushState();
  }
}

pushToggle?.addEventListener("click", toggleDevicePush);
refreshPushState();

/* INITIALIZATION */
startNotificationsPage();
