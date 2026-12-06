const router = require("express").Router();
const {
  AlbumCreateValidator,
  AlbumUpdateValidator,
  PhotoCreateValidator,
  PhotoBatchCreateValidator,
  PhotoUpdateValidator,
  AlbumListValidator,
  PositiveIdParamsValidator,
} = require("@validators/blog/album");
const { AlbumService, PhotoService } = require("@service/blog/album");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");
const auth = new Auth();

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

router.post("/photo/create", auth.m(), validate(PhotoCreateValidator), async (req, res) => {
  res.success(await PhotoService.create(req));
});

router.post("/photo/batch-create", auth.m(), validate(PhotoBatchCreateValidator), async (req, res) => {
  res.success(await PhotoService.batchCreate(req));
});

router.post("/photo/batch-delete", auth.m(), async (req, res) => {
  res.success(await PhotoService.batchDelete(req));
});

router.put("/photo/:id", auth.m(), validate(PhotoUpdateValidator), async (req, res) => {
  res.success(await PhotoService.update(req));
});

router.delete("/photo/del", auth.m(), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await PhotoService.destroy(req));
});

module.exports = router;