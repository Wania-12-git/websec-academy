const express = require("express");
const router = express.Router();

const {
    testDatabase
} = require("../controllers/databaseController");

router.get("/test", testDatabase);

module.exports = router;