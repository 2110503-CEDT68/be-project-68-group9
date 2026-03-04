const Booking = require('../models/Booking');
const Hotel = require('../models/Hotel');

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Public
exports.getBookings = async (req, res, next) => {
    let query;
    if(req.user.role !== 'admin') {
        query = Booking.find({ user: req.user.id }).populate({
            path: 'hotel',
            select: 'name address district province postalcode tel region' 
        });
    } else {
        if (req.params.hotelId) {
            query = Booking.find({ hotel: req.params.hotelId }).populate({
                path: "hotel",
                select: "name address district province postalcode tel region"
            });
        } else {
            query = Booking.find().populate({
                path: 'hotel',
                select: 'name address district province postalcode tel region'
            });
        }
    }
    try {
        const bookings = await query;
        res.status(200).json({ success: true, count: bookings.length, data: bookings });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Cannot find Booking' });
    }
}

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Public
exports.getBooking = async (req, res, next) => {
    try {
        const booking = await Booking.findById(req.params.id).populate({
            path: 'hotel',
            select: 'name address district province postalcode tel region'
        });

        if (!booking) {
            return res.status(404).json({ success: false, message: `No booking with the id of ${req.params.id}` });
        }

        res.status(200).json({ success: true, data: booking });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: 'Cannot find Booking' });
    }
}

// @desc    Add booking
// @route   POST /api/hotels/:hotelId/bookings
// @access  Private
exports.addBooking = async (req, res, next) => {
    try {
        req.body.hotel = req.params.hotelId;
        req.body.user = req.user.id;

        const hotel = await Hotel.findById(req.params.hotelId);

        if (!hotel) {
            return res.status(404).json({ success: false, message: `No hotel with the id of ${req.params.hotelId}` });
        }

        if(req.user.role !== 'admin') {
            const existingBookings = await Booking.find({ user: req.user.id });
            const totalNights = existingBookings.reduce((acc, b) => acc + b.numOfNights, 0);
            const requestedNights = req.body.numOfNights ? parseInt(req.body.numOfNights, 10) : 0;
            
            if (totalNights >= 3) {
                return res.status(400).json({ success: false, message: `The user with ID ${req.user.id} has already booked 3 nights` });
            }
            if (totalNights + requestedNights > 3) {
                return res.status(400).json({ success: false, message: `The user with ID ${req.user.id} cannot book more than 3 nights in total. You can only book ${3 - totalNights} more night(s)` });
            }
        }

        const booking = await Booking.create(req.body);

        res.status(200).json({ success: true, data: booking });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: err.message || 'Cannot create Booking' });
    }
}

// @desc    Update booking
// @route   PUT /api/bookings/:id
// @access  Private
exports.updateBooking = async (req, res, next) => {
    try {
        let booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ success: false, message: `No booking with the id of ${req.params.id}` });
        }

        if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ success: false, message: `User ${req.user.id} is not authorized to update this booking` });
        }
        if(req.user.role !== 'admin' && req.body.numOfNights) {
            const existingBookings = await Booking.find({ user: req.user.id });
            const otherBookingsTotalNights = existingBookings.reduce((acc, b) => {
                if (b._id.toString() !== req.params.id) {
                    return acc + b.numOfNights;
                }
                return acc;
            }, 0);
            const requestedNights = parseInt(req.body.numOfNights, 10);

            if ((otherBookingsTotalNights + requestedNights) > 3) {
                return res.status(400).json({ success: false, message: `Cannot update booking. The user cannot exceed 3 nights in total (you can only book ${3 - otherBookingsTotalNights} more night(s))` });
            }
        }

        booking = await Booking.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        res.status(200).json({ success: true, data: booking });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: 'Cannot update Booking' });
    }
}

// @desc    Delete booking
// @route   DELETE /api/bookings/:id
// @access  Private
exports.deleteBooking = async (req, res, next) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ success: false, message: `No booking with the id of ${req.params.id}` });
        }

        if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(401).json({ success: false, message: `User ${req.user.id} is not authorized to delete this booking` });
        }

        await booking.deleteOne();
        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: 'Cannot delete Booking' });
    }
}