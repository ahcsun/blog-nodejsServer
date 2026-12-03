/**
 * @description 评论的路由 API 接口
 * @description Comment's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const {
  CommentCreateValidator,
  CommentUpdateValidator,
  CommentListValidator,
  PositiveIdParamsValidator,
} = require("@validators/blog/comment");
const { CommentService } = require("@service/blog/comment");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

/**
 * 创建评论（登录用户）
 */
router.post(
  "/comment/create",
  auth.m(),
  validate(CommentCreateValidator),
  async (req, res) => {
    res.success(await CommentService.create(req));
  },
);

/**
 * 删除评论（需 content:delete）
 */
router.delete(
  "/comment/del",
  auth.hasPermission("content:delete"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await CommentService.destroy(req));
  },
);

/**
 * 更新评论状态（需 content:review）
 */
router.put(
  "/comment/update",
  auth.hasPermission("content:review"),
  validate(CommentUpdateValidator),
  async (req, res) => {
    res.success(await CommentService.update(req));
  },
);

/**
 * 评论列表（公开）
 */
router.get(
  "/comment/getData",
  validate(CommentListValidator),
  async (req, res) => {
    const { list, meta } = await CommentService.list(req);
    res.page(list, meta);
  },
);

/**
 * 评论详情（公开）
 */
router.get(
  "/comment/detail",
  validate(CommentListValidator),
  async (req, res) => {
    res.success(await CommentService.detail(req));
  },
);

/**
 * 关联目标下的评论列表（公开）
 */
router.get(
  "/comment/target/list",
  validate(CommentListValidator),
  async (req, res) => {
    const data = await CommentService.targetList(req);
    res.success(data);
  },
);

module.exports = router;
