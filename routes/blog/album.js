const router = require("express").Router();
const {
  AlbumCreateValidator,
  AlbumUpdateValidator,
  PhotoGroupCreateValidator,
  PhotoGroupUpdateValidator,
  PhotoUpdateValidator,
  AlbumListValidator,
  PositiveIdParamsValidator,
} = require("@validators/blog/album");
const {
  AlbumService,
  PhotoGroupService,
  PhotoService,
} = require("@service/blog/album");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");
const auth = new Auth();

// ============ 相册 ============
router.get("/album/list", auth.m(), validate(AlbumListValidator), async (req, res) => {
  res.success(await AlbumService.list(req));
});

router.get("/album/:id", auth.m(), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await AlbumService.detail(req));
});

router.post("/album/create", auth.m(), validate(AlbumCreateValidator), async (req, res) => {
  res.success(await AlbumService.create(req));
});

router.put("/album/:id", auth.m(), validate(AlbumUpdateValidator), async (req, res) => {
  res.success(await AlbumService.update(req));
});

router.delete("/album/del", auth.m(), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await AlbumService.destroy(req));
});

// ============ 照片组 ============
// 创建组 + 批量插入照片（一次请求）
router.post("/photo/group/create", auth.m(), validate(PhotoGroupCreateValidator), async (req, res) => {
  res.success(await PhotoGroupService.create(req));
});

// 更新组（标题、上传时间）
router.put("/photo/group/:id", auth.m(), validate(PhotoGroupUpdateValidator), async (req, res) => {
  res.success(await PhotoGroupService.update(req));
});

// 删除组（级联删组内所有照片）
router.delete("/photo/group/:id", auth.m(), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await PhotoGroupService.destroy(req));
});

// ============ 单张照片 ============
// 更新单张照片（拍摄时间、标题）
router.put("/photo/:id", auth.m(), validate(PhotoUpdateValidator), async (req, res) => {
  res.success(await PhotoService.update(req));
});

// 删除单张照片
router.delete("/photo/del", auth.m(), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await PhotoService.destroy(req));
});

module.exports = router;