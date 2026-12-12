function isThisType(val) {
  for (let key in this) {
    if (this[key] === val) {
      return true
    }
  }
  return false
}

const LoginType = {
  USER_MINI_PROGRAM: 100,
  USER_EMAIL: 101,
  USER_MOBILE: 102,
  ADMIN_EMAIL: 200,
  isThisType
}

// 系统内置角色编码，业务代码不要散落字符串
const RoleCode = {
  SUPER_ADMIN: "super_admin"
};

module.exports = {
  LoginType,
  RoleCode
}
