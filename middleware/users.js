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
    static findOne(filter) {
        const db = getDB();
        const query = { ...filter };

        if (query.email && typeof query.email === 'string') {
            query.email = query.email.trim().toLowerCase();
        }
        if (query._id && typeof query._id === 'string') {
            query._id = new ObjectId(query._id);
        }

        return db.collection('users').findOne(query);
    }
};