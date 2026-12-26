const { getDB } = require('../utils/database');
const { UserId } = require('mongodb');

module.exports = class Users {
    constructor(_id, email, name, Country, PhoneNo, password) {
        this._id = _id,
            this.email = email,
            this.name = name,
            this.Country = Country,
            this.PhoneNo = PhoneNo,
            this.password = password
    } save() {
        const db = getDB();
        return db.collection('users').insertOne(this)
            .then(() => {
                console.log("User saved");
            })
            .catch((err) => {
                console.log(err);
                throw err;
            });
    }
}