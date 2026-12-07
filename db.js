const { Sequelize, DataTypes } = require("sequelize");

const sequelize = new Sequelize(process.env.DATABASE_URL || "postgres://lab:lab@127.0.0.1:5432/lab", {
  logging: false,
});
const Item = sequelize.define("Item", {
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
}, { tableName: "items", timestamps: false });

module.exports = { sequelize, Item };
