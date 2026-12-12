/**
 * 后端冒烟测试：Node 18+ 直接运行。
 * 运行：node test/smoke.js
 *
 * 当前登录策略：
 * - 管理端：X-Admin-Client: 1 + HttpOnly Cookie
 * - Nuxt/普通 Web（含手机浏览器）：HttpOnly Cookie
 * - 不再有 X-Client-Type: mobile
 */
const BASE = process.env.API_BASE || "http://localhost:5000/api/v1";
const jwt = require("jsonwebtoken");
const config = require("../config");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed += 1;
    console.log(`  ok - ${message}`);
  } else {
    failed += 1;
    console.error(`  FAIL - ${message}`);
  }
}

function captureCookies(response, jar) {
  const values = response.headers.getSetCookie?.() || [];
  values.forEach((cookie) => {
    const pair = cookie.split(";")[0];
    const index = pair.indexOf("=");
    if (index === -1) return;
    const name = pair.slice(0, index);
    const value = pair.slice(index + 1);
    if (value) jar[name] = value;
    else delete jar[name];
  });
}

function cookieHeader(jar) {
  return Object.entries(jar)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

async function request(path, options = {}) {
  const { method = "GET", data, cookie, admin = false, csrf, jar } = options;
  const headers = {
    "Content-Type": "application/json",
  };
  if (cookie) headers.Cookie = cookie;
  if (admin) headers["X-Admin-Client"] = "1";
  if (csrf && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers["X-CSRF-Token"] = csrf;
  }

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (jar) captureCookies(response, jar);

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

async function getCaptcha(jar) {
  const { body } = await request("/user/captcha", { jar });
  const base64 = body.data.image.split(",")[1];
  const svg = Buffer.from(base64, "base64").toString("utf8");
  const code = [...svg.matchAll(/>([A-Z0-9])<\/text>/g)].map((m) => m[1]).join("");
  return { id: body.data.id, code };
}

async function login(email, password, { admin = false } = {}) {
  const jar = {};
  const captcha = await getCaptcha(jar);
  const { body } = await request("/user/login", {
    method: "POST",
    admin,
    jar,
    data: {
      email,
      password,
      captchaId: captcha.id,
      captchaCode: captcha.code,
    },
  });
  return { body, jar, cookie: cookieHeader(jar), csrf: jar[admin ? "admin_csrf" : "auth_csrf"] };
}

async function main() {
  console.log("1. 公开接口");
  const list = await request("/article/getData?page=1&limit=10&status=draft");
  assert(list.status === 200, "公开文章列表 200");
  assert(
    (list.body.data.list || []).every((item) => item.status === "published"),
    "匿名传 status=draft 仍只返回 published"
  );

  console.log("2. 登录 + 验证码");
  const normal = await login("user@test.com", "Abc123!@");
  assert(normal.body.code === 200 && normal.body.data.success === "登录成功", "普通用户登录成功");
  assert(!normal.body.data.token, "普通 Web 登录不返回 token（HttpOnly Cookie）");
  assert(!!normal.jar.auth_token, "普通用户写入 auth_token Cookie");

  const admin = await login("admin@test.com", "Abc123!@", { admin: true });
  assert(admin.body.code === 200 && admin.body.data.success === "登录成功", "管理员登录成功");

  const normalAsAdmin = await login("user@test.com", "Abc123!@", { admin: true });
  assert(normalAsAdmin.body.code === 10070, "普通用户不能通过管理端登录");
  assert(!admin.body.data.token, "管理端登录不返回 token（HttpOnly Cookie）");
  assert(!!admin.jar.admin_token && !!admin.csrf, "管理端写入 admin_token + admin_csrf");
  assert(!admin.jar.admin_logged_in, "管理端不再写可读 admin_logged_in 标记");

  const adminInfo = await request("/user/userInfo", { cookie: admin.cookie, admin: true });
  assert(adminInfo.status === 200 && adminInfo.body.data?.username, "管理端 /userInfo 可恢复用户");
  const normalInfo = await request("/user/userInfo", { cookie: normal.cookie });
  assert(normalInfo.status === 200 && normalInfo.body.data?.username, "Nuxt /userInfo 可恢复用户");

  const expiredToken = jwt.sign(
    { uid: 1, scope: 1 },
    config.security.secretKey,
    { expiresIn: -1 }
  );
  const expiredUserInfo = await request("/user/userInfo", {
    cookie: `auth_token=${expiredToken}`,
  });
  assert(expiredUserInfo.status === 401, "Nuxt 过期会话 /userInfo 返回 401");

  const expiredAdminInfo = await request("/user/userInfo", {
    cookie: `admin_token=${expiredToken}`,
    admin: true,
  });
  assert(expiredAdminInfo.status === 401, "管理端过期会话 /userInfo 返回 401");

  console.log("3. 系统设置 / 监控 / 日志");
  const settings = await request("/system/settings", { cookie: admin.cookie, admin: true });
  assert(settings.status === 200 && settings.body.data.basic, "系统设置读取成功");

  const saveSettings = await request("/system/settings", {
    method: "PUT",
    cookie: admin.cookie,
    admin: true,
    csrf: admin.csrf,
    data: {
      basic: { system_name: settings.body.data.basic.system_name || "HcAdmin" },
      security: { max_login_attempts: 5 },
    },
  });
  assert(saveSettings.status === 200, "系统设置保存成功");

  const monitor = await request("/system/monitor", { cookie: admin.cookie, admin: true });
  assert(monitor.status === 200 && monitor.body.data.server, "系统监控读取成功");

  await new Promise((resolve) => setTimeout(resolve, 300));
  const logs = await request("/system/logs?page=1&page_size=20", { cookie: admin.cookie, admin: true });
  assert(logs.status === 200 && Array.isArray(logs.body.data.list), "系统日志读取成功");
  assert(logs.body.data.list.length > 0, "写操作已写入操作日志");

  console.log("3.1 系统会话超时");
  await request("/system/settings", {
    method: "PUT",
    cookie: admin.cookie,
    admin: true,
    csrf: admin.csrf,
    data: { security: { session_timeout: 5 } },
  });
  const shortSession = await login("user@test.com", "Abc123!@");
  const shortPayload = jwt.decode(shortSession.jar.auth_token);
  assert(
    shortPayload.exp - shortPayload.iat === 5 * 60,
    "新登录 JWT 使用系统 session_timeout"
  );

  await request("/system/settings", {
    method: "PUT",
    cookie: admin.cookie,
    admin: true,
    csrf: admin.csrf,
    data: { security: { session_timeout: 60 } },
  });

  console.log("4. 权限边界");
  const adminArticles = await request("/article/admin/list?page=1&limit=100", {
    cookie: admin.cookie,
    admin: true,
  });
  assert(adminArticles.status === 200, "管理员可读后台文章列表");
  const draft = (adminArticles.body.data.list || []).find((item) => item.status !== "published");
  if (draft) {
    const publicDraft = await request(`/article/detail?id=${draft.id}`);
    assert(publicDraft.status === 404, "匿名不能读未发布文章详情");
  }
  assert(
    (await request("/article/admin/list", { cookie: normal.cookie })).status === 403,
    "普通用户不能读后台文章列表"
  );
  assert(
    (await request("/system/settings", { cookie: normal.cookie })).status === 403,
    "普通用户不能读系统设置"
  );

  console.log("5. 评论公开隔离");
  const comments = await request("/comment/target/list?article_id=1");
  assert(comments.status === 200, "文章评论列表 200");
  assert(
    (comments.body.data.data || []).every((item) => item.status === "approved"),
    "公开评论只返回 approved"
  );

  console.log("6. 权限目录");
  const permissionTree = await request("/permission/tree", { cookie: admin.cookie, admin: true });
  assert(permissionTree.status === 200, "权限树读取成功");
  const permissionCodes = [];
  const walk = (nodes) => {
    (nodes || []).forEach((node) => {
      if (node.code) permissionCodes.push(node.code);
      walk(node.children);
    });
  };
  walk(permissionTree.body.data);
  assert(permissionCodes.includes("site:setting"), "站点设置权限存在");
  assert(permissionCodes.includes("system:settings"), "框架系统设置权限存在");
  assert(!permissionCodes.includes("custom:test"), "无消费方的假自定义权限已清除");

  console.log("7. 超级管理员账号保护");
  const userList = await request("/user/list?page=1&page_size=50", { cookie: admin.cookie, admin: true });
  const superUser = (userList.body.data.rows || []).find((u) => u.username === "超级管理员");
  assert(!!superUser, "用户列表可定位超级管理员");
  if (superUser) {
    const updateSuper = await request(`/user/${superUser.id}`, {
      method: "PUT",
      cookie: admin.cookie,
      admin: true,
      csrf: admin.csrf,
      data: { status: 0 },
    });
    assert(updateSuper.status === 403, "超级管理员账号不可被用户管理接口修改");

    const deleteSuper = await request(`/user/${superUser.id}`, {
      method: "DELETE",
      cookie: admin.cookie,
      admin: true,
      csrf: admin.csrf,
    });
    assert(deleteSuper.status === 403, "超级管理员账号不可被用户管理接口删除");
  }

  console.log("8. 编辑角色权限边界");
  const editor = await login("editor@test.com", "Abc123!@");
  assert(editor.body.code === 200 && !!editor.jar.auth_token, "内容编辑登录成功");
  const editorAdminArticles = await request("/article/admin/list?page=1&limit=1", {
    cookie: editor.cookie,
  });
  assert(editorAdminArticles.status === 200, "内容编辑可读后台文章");
  assert(
    (await request("/user/list", { cookie: editor.cookie })).status === 403,
    "内容编辑不能读用户管理"
  );
  assert(
    (await request("/system/settings", { cookie: editor.cookie })).status === 403,
    "内容编辑不能读系统设置"
  );

  console.log("9. 博客站点设置权限");
  assert(
    (await request("/blog/setting/site_basic", {
      method: "PUT",
      cookie: normal.cookie,
      csrf: normal.csrf,
      data: {},
    })).status === 403,
    "普通用户不能修改站点设置"
  );
  assert(
    (await request("/blog/setting/site_basic", {
      method: "PUT",
      cookie: admin.cookie,
      admin: true,
      csrf: admin.csrf,
      data: {},
    })).status === 200,
    "管理员可以修改站点设置"
  );

  console.log("10. 验证码/管理端 Cookie 边界");
  const noCaptcha = await request("/user/login", {
    method: "POST",
    data: { email: "user@test.com", password: "Abc123!@" },
  });
  assert(noCaptcha.body.code === 10030, "无验证码登录被拒绝");

  const adminCookieNoHeader = await request("/user/userInfo", { cookie: admin.cookie });
  assert(adminCookieNoHeader.status === 401, "管理端 Cookie 缺少 X-Admin-Client 被拒绝");

  const userCookieAsAdmin = await request("/user/userInfo", {
    cookie: normal.cookie,
    admin: true,
  });
  assert(userCookieAsAdmin.status === 401, "管理端标识请求不认前台 auth_token");

  const normalWriteNoCsrf = await request("/comment/1/like", {
    method: "POST",
    cookie: normal.cookie,
  });
  assert(normalWriteNoCsrf.body.code === 10070, "Cookie 写请求缺 CSRF 被拒绝");

  console.log("11. 管理端注销隔离");
  const adminLogout = await request("/user/logout", {
    method: "POST",
    cookie: admin.cookie,
    admin: true,
    csrf: admin.csrf,
    jar: admin.jar,
  });
  assert(adminLogout.status === 200, "管理端注销成功");
  const adminAfterLogout = await request("/user/userInfo", {
    cookie: cookieHeader(admin.jar),
    admin: true,
  });
  assert(adminAfterLogout.status === 401, "管理端注销后管理端会话失效");
  const normalAfterAdminLogout = await request("/user/userInfo", { cookie: normal.cookie });
  assert(normalAfterAdminLogout.status === 200, "管理端注销不影响 Nuxt 会话");

  console.log(`\n结果: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("测试异常:", error);
  process.exit(1);
});
