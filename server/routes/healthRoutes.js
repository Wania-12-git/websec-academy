
const express = require("express");
const router = express.Router();

const { getHealth } = require("../controllers/healthController");

router.get("/", getHealth);

module.exports = router;
router.get("/error-test", (req, res, next) => {
    const error = new Error("Test error");
    next(error);
});