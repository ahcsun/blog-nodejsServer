/**
 * @description 分类的路由 API 接口
 * @description Category's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const {
  CreateCategoryValidator,
  UpdateCategoryValidator,
  PositiveIdParamsValidator,
} = require("@validators/blog/category");
const { CategoryService } = require("@service/blog/category");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

/**
 * 创建分类
 */
router.post(
  "/category/create",
  auth.hasPermission("category:create"),
  validate(CreateCategoryValidator),
  async (req, res) => {
    res.success(await CategoryService.create(req));
  },
);

/**
 * 删除分类
 */
router.delete(
  "/category/del",
  auth.hasPermission("category:delete"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await CategoryService.destroy(req));
  },
);

/**
 * 更新分类
 */
router.put(
  "/category/update",
  auth.hasPermission("category:update"),
  validate(UpdateCategoryValidator),
  async (req, res) => {
    res.success(await CategoryService.update(req));
  },
);

/**
 * 获取所有的分类
 */
router.get("/category/getData", async (req, res) => {
  res.success(await CategoryService.list(req.query));
});

module.exports = router;
