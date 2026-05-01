    // server/routes/product.routes.js


    const router = require("express").Router();
    const controller = require("../controllers/Product.controller");

    router.post("/", controller.createProduct);
    router.get("/", controller.getAllProducts);
    router.put("/:id", controller.updateProduct);
    router.delete("/:id", controller.deleteProduct);

    module.exports = router;
