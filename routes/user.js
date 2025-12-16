/**
 * @description 用户的路由 API 接口
 * @description User's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const { RegisterValidator, UserLoginValidator } = require("@validators/user");

const { UserDao } = require("@service/user");
const { LoginManager } = require("@service/login");

const { Auth } = require("@middlewares/auth");
const { FormatResult } = require("@lib/helper");

const auth = new Auth();
const fmobj = new FormatResult();

// 用户注册
router.post("/register", async (req, res) => {
  // 通过验证器校验参数是否通过
  const { data: { body: { email, password2, username } }, checkUserByEmail } = await new RegisterValidator().validate(req);
  await checkUserByEmail(email);

  // 创建用户
  const data = await UserDao.create({
    email,
    password: password2,
    username,
  });
  // 返回结果
  res.status(200).send(fmobj.json(data));
});

// 用户登录
router.post("/login", async (req, res) => {
  const { data: { body: { email, password }} } = await new UserLoginValidator().validate(req);
  // 查询
  const token = await LoginManager.userLogin({ email, password,});
  // 返回结果
  res.status(200).send(fmobj.json({ token }));
});

// 获取用户信息
router.get("/userInfo", auth.m(auth.ADMIN), async (req, res) => {
  // 查询用户信息
  const data = await UserDao.detail(req.auth.uid);
  // 返回结果
  res.status(200).send(fmobj.json(data));
});


// // 获取用户列表
// // 需要管理员及以上才能操作
// router.get('/list', new Auth(AUTH_ADMIN).m(), async (ctx) => {
//     // 查询用户信息
//     let [err, data] = await UserDao.list(ctx.query);
//     if (!err) {
//         ctx.response.status = 200;
//         ctx.body = res.json(data)
//     } else {
//         ctx.body = res.fail(err)
//     }
// })


// // 需要管理员及以上才能操作
// router.delete('/delete/:id', new Auth(AUTH_ADMIN).m(), async (ctx) => {
//     // 通过验证器校验参数是否通过
//     const v = await new PositiveIdParamsValidator().validate(ctx);

//     // 获取用户ID参数
//     const id = v.get('path.id');
//     // 删除用户
//     const [err, data] = await UserDao.destroy(id);
//     if (!err) {
//         ctx.response.status = 200;
//         ctx.body = res.success('删除用户成功');
//     } else {
//         ctx.body = res.fail(err);
//     }
// })

// // 获取更新用户信息
// // 需要管理员及以上才能操作
// router.put('/update/:id', new Auth(AUTH_ADMIN).m(), async (ctx) => {
//     // 通过验证器校验参数是否通过
//     const v = await new PositiveIdParamsValidator().validate(ctx);

//     // 获取用户ID参数
//     const id = v.get('path.id');
//     // 删除用户
//     const [err, data] = await UserDao.update(id, v);
//     if (!err) {
//         ctx.response.status = 200;
//         ctx.body = res.success('更新用户成功');
//     } else {
//         ctx.body = res.fail(err);
//     }
// })


module.exports = router;
