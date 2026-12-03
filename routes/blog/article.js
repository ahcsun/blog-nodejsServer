/**
 * @description 文章的路由 API 接口
 * @description Article's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const {
  ArticleValidator,
  ArticleUpdateValidator,
  PositiveIdParamsValidator,
  ArticleListValidator,
} = require("@validators/blog/article");
const { ArticleService } = require("@service/blog/article");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");
const { uploading } = require("@lib/upload");

const auth = new Auth();

/**
 * 创建文章（需 content:create）
 */
router.post(
  "/article/create",
  auth.hasPermission("content:create"),
  uploading.single("img"),
  validate(ArticleValidator),
  async (req, res) => {
    res.success(await ArticleService.create(req));
  },
);

/**
 * 删除文章（需 content:delete）
 */
router.delete(
  "/article/del",
  auth.hasPermission("content:delete"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.destroy(req));
  },
);

/**
 * 更新文章（需 content:update）
 */
router.put(
  "/article/update",
  auth.hasPermission("content:update"),
  validate(ArticleUpdateValidator),
  async (req, res) => {
    res.success(await ArticleService.update(req));
  },
);

/**
 * 获取文章列表（公开）
 */
router.get(
  "/article/getData",
  validate(ArticleListValidator),
  async (req, res) => {
    const { list, meta } = await ArticleService.list(req);
    res.page(list, meta);
  },
);

/**
 * 查询文章详情（公开）
 */
router.get("/article/detail", async (req, res) => {
  res.success(await ArticleService.detail(req));
});

module.exports = router;
