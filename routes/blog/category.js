/**
 * @description 分类的路由 API 接口
 * @description Category's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const { createCategoryValidator, positiveIdParamsValidator, updateCategoryValidator } = require("@validators/blog/category");
const { CategoryDao } = require("@service/blog/category");
const { Auth } = require("@middlewares/auth");
const { FormatResult } = require("@lib/helper");
const fmobj = new FormatResult();
const auth = new Auth();

/**
 * 创建分类
 */
router.post("/category/create", auth.m(auth.Auth), async (req, res) => {
  // 通过验证器校验参数是否通过
  const v = await createCategoryValidator.validate(req);
  await v.checkCategoryByName();
  //创建分类
  const data = await CategoryDao.create(v.get('body'));
  // 返回结果
  res.status(200).send(fmobj.json(data));
});

/**
 * 删除分类
 */
router.delete("/category/del", auth.m(auth.Auth), async (req, res) => {
  // 通过验证器校验参数是否通过
  const v = await positiveIdParamsValidator.validate(req);
  await v.checkCategoryById();
  //删除分类
  await CategoryDao.destroy(v.data.body.id);
  // 返回结果
  res.status(200).send(fmobj.success("删除分类成功"));
});

/**
 * 更新分类
 */
router.put("/category/update", auth.m(auth.ADMIN), async (req, res) => {
  // 通过验证器校验参数是否通过
  const v = await updateCategoryValidator.validate(req);
  await v.checkCategoryById();
  await v.checkCategoryNeIdToName();
  //更新分类
  await CategoryDao.update(v.get('body'));
  // 返回结果
  res.status(200).send(fmobj.success("更新分类成功"));
});

/**
 * 获取所有的分类
 */
router.get("/category/getData", async (req, res) => {
  // 获取分类
  const data = await CategoryDao.list(req.query);
  // 返回结果
  res.status(200).send(fmobj.json(data));
});

module.exports = router;
