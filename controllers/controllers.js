const Product = require('../data/product');
const Users = require('../data/users');
const bcrypt = require('bcryptjs');
const { check, validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

const db = require('../utils/database');
exports.home = (req, res, next) => {
    res.render('home');
    console.log('HOME PAGE');
};
exports.login = (req, res, next) => {
    res.render('login');
    console.log('LOGIN PAGE');
};
exports.createUser = (req, res, next) => {
    res.render('createUser');
    console.log('CREATE USER PAGE');
}
exports.postlogin = async (req, res, next) => {
    console.log(req.body);
    const { email, password } = req.body;
    const user = await Users.findOne({ email });
    if (!user) {
        return res.redirect('/login');
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
        return res.redirect('/login');
    }
    res.redirect('/home');
    console.log("homepageafterloggedin");

}
exports.logout = (req, res, next) => {
    res.cookie('isLoggedin', false);
    res.redirect('/');
    console.log('logout');

}
exports.product = (req, res, next) => {
    Product.fetchAll().then((products) => {
        res.render('product', { products });
        console.log('PRODUCT PAGE');
    }).catch((err) => {
        console.log(err);
        res.send("Error fetching products");
    });
};


exports.productDetail = (req, res, next) => {

    const id = req.params.id;

    console.log("Received ID:", id);

    Product.findById(id)
        .then((product) => {

            console.log("Product Found:", product);

            if (!product) {
                return res.status(404).send("Product Not Found");
            }

            res.render('productDetail', { product });

        })
        .catch(err => {
            console.log(err);
            res.status(500).send("Something went wrong");
        });

};

exports.sellProductPage = (req, res) => {
    res.render('sell');
    console.log("SELL PAGE");
};

exports.addUser = async (req, res) => {
    try {
        const { email, name, Country, PhoneNo, password } = req.body;

        if (!email || !password) {
            return res.status(400).send("Email and password are required");
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if user already exists (using the static findOne added to Users)
        const existingUser = await Users.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).send("User already exists with this email");
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = new Users(null, normalizedEmail, name, Country, PhoneNo, hashedPassword);

        await user.save();

        console.log("User successfully saved:", normalizedEmail);
        return res.redirect('/home');
    } catch (error) {
        console.error("Error saving user:", error);
        return res.status(500).send("Server Error");
    }
};
exports.addProduct = async (req, res) => {
    console.log("ADD PRODUCT ROUTE HIT");
    console.log(req.body)
    const { name, category, price, quantity, description, size } = req.body;
    const photo = req.file ? `/uploads/${req.file.filename}` : (req.body.photo || null);
    console.log(req.file);
    const product = new Product(
        null,
        name,
        category,
        Number(price),
        photo,
        Number(quantity),
        description,
        size
    );
    try {
        await product.save();
        console.log("Product saved successfully");
        res.redirect('/products');

    } catch (err) {
        console.log(err);
        res.send("Error saving product");
    }
};

exports.authentication = [
    check('password')
        .isLength({ min: 8 })
        .isStrongPassword({ minSymbols: 1, minNumbers: 1, minUppercase: 1 })
        .withMessage('Password is too weak'),
    // check('cpassword')
    //     .equals(password)
    (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).send(errors.array());
        }

        next();
    }
];

exports.deleteProduct = async (req, res) => {
    const { id } = req.params;
    console.log("DELETE PRODUCT ROUTE HIT");
    console.log("Product ID:", id);
    try {
        const result = await Product.deleteById(id);
        console.log("Delete result:", result)
        res.redirect('/manageproducts');
    } catch (err) {
        console.log("DELETE ERROR:", err);
        res.send("Error deleting product");

    }

};
exports.manageProducts = (req, res, next) => {

    Product.fetchAll()
        .then(products => {

            res.render('manageProducts', {
                products: products
            });

        })
        .catch(err => {
            console.log(err);
        });

};
// Display the edit product page
exports.getEditProduct = (req, res, next) => {
    const productId = req.params.id;

    Product.findById(productId)
        .then(product => {
            res.render('edit-product', {
                product: product
            });
        })
        .catch(err => {
            console.log(err);
            next(err);
        });
};

exports.postEditProduct = async (req, res, next) => {
    try {
        const updateData = {};
        const productId = req.params.id;
        const { name, category, price, quantity, description } = req.body;

        if (typeof name === 'string' && name.trim() !== '') {
            updateData.name = name.trim();
        }

        if (typeof category === 'string' && category.trim() !== '') {
            updateData.category = category.trim();
        }

        if (price !== undefined && price !== null && String(price).trim() !== '') {
            const parsedPrice = Number(price);
            if (!Number.isNaN(parsedPrice)) {
                updateData.price = parsedPrice;
            }
        }

        if (quantity !== undefined && quantity !== null && String(quantity).trim() !== '') {
            const parsedQuantity = Number(quantity);
            if (!Number.isNaN(parsedQuantity)) {
                updateData.quantity = parsedQuantity;
            }
        }

        if (typeof description === 'string' && description.trim() !== '') {
            updateData.description = description.trim();
        }

        const existingProduct = await Product.findById(productId);
        const hasNewFile = Boolean(req.file && req.file.filename);

        if (hasNewFile) {
            updateData.photo = req.file.filename;
        }

        if (Object.keys(updateData).length === 0) {
            return res.redirect('/edit-product/' + productId);
        }

        await Product.updateById(productId, updateData);

        if (hasNewFile && existingProduct && existingProduct.photo) {
            const oldFilename = path.basename(existingProduct.photo);
            if (oldFilename !== req.file.filename) {
                const oldFilePath = path.join(__dirname, '..', 'uploads', oldFilename);
                fs.unlink(oldFilePath, (err) => {
                    if (err && err.code !== 'ENOENT') {
                        console.log('Failed to delete old image:', err);
                    }
                });
            }
        }

        res.redirect('/edit-product/' + productId);
    } catch (err) {
        console.log(err);
        next(err);
    }
};

