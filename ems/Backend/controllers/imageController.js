// controllers/imageController.js
import Image from "../models/Image.js";

// Stored images are named "<image id>.<ext>", for example 6650c1d2e4b0a1b2c3d4e5f6.jpg
export const IMAGE_NAME = /^([a-f0-9]{24})\.(jpg|jpeg|png|webp|gif)$/;

export const imageIdFromName = (name) => {
  const match = IMAGE_NAME.exec(name || "");
  return match ? match[1] : null;
};

/** Deletes a stored image by its file name. Old disk file names are ignored. */
export const deleteImageByName = async (name) => {
  const id = imageIdFromName(name);
  if (id) await Image.deleteOne({ _id: id }).catch(() => {});
};

// GET /uploads/:name
// Images saved before this change are plain files in public/uploads and are
// served by express.static before this handler runs.
export const serveImage = async (req, res, next) => {
  const id = imageIdFromName(req.params.name);
  if (!id) return next();
  try {
    const image = await Image.findById(id);
    if (!image) return res.status(404).end();
    res.set({
      "Content-Type": image.contentType,
      "Content-Length": image.size,
      // An image never changes after upload (a new photo gets a new id)
      "Cache-Control": "public, max-age=31536000, immutable",
    });
    return res.send(image.data);
  } catch (err) {
    console.error("serveImage error:", err.message);
    return res.status(500).end();
  }
};
