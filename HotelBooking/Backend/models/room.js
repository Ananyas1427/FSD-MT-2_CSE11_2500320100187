const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
    roomNumber: {
        type: String,
        required: true,
        unique: true
    },
    roomType: {
        type: String,
        enum: ["Single", "Double", "Deluxe"],
        required: true
    },
    pricePerNight: {
        type: Number,
        required: true,
        min: 1
    },
    capacity: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isInteger
    },
    amenities: {
        type: [String],
        default: []
    },
    status: {
        type: String,
        enum: ["Available", "Maintenance"],
        default: "Available"
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Room", roomSchema);