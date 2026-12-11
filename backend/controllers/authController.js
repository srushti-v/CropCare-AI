
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const registerUser = async (body) => {
  try {
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return {
        statusCode: 400,
        data: { success: false, message: "Please fill all fields." }
      };
    }

    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser) {
      return {
        statusCode: 400,
        data: { success: false, message: "Email already registered." }
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword
    });

    return {
      statusCode: 201,
      data: {
        success: true,
        message: "Registration successful!",
        user: {
          id: user._id,
          name: user.name,
          email: user.email
        }
      }
    };
  } catch (error) {
    console.error("Registration error:", error.message);

    return {
      statusCode: 500,
      data: { success: false, message: "Registration failed." }
    };
  }
};

const loginUser = async (body) => {
  try {
    const { email, password } = body;

    if (!email || !password) {
      return {
        statusCode: 400,
        data: { success: false, message: "Please enter email and password." }
      };
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return {
        statusCode: 401,
        data: { success: false, message: "Invalid email or password." }
      };
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return {
        statusCode: 401,
        data: { success: false, message: "Invalid email or password." }
      };
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return {
      statusCode: 200,
      data: {
        success: true,
        message: "Login successful!",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email
        }
      }
    };
  } catch (error) {
    console.error("Login error:", error.message);

    return {
      statusCode: 500,
      data: { success: false, message: "Login failed." }
    };
  }
};

module.exports = { registerUser, loginUser };
