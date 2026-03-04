const User = require('../models/User');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register=async (req,res,next)=>{ 
    try {

        const {name, tel, email, password, role}=req.body;

        
        const user=await User.create({
            name,
            tel,
            email,
            password,
            role
        });
        
        sendTokenResponse(user,200,res);
    } catch (err) {
        res.status(400).json({ success:false, message: err.message });
        console.log(err.stack);
    }
}

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login=async (req,res,next)=>{
    try {
        const {email,password}=req.body;

        //Validate email & password
        if(!email || !password) {
            return res.status(400).json({ success:false, message:'Please provide an email and password' });
        }

        //Check for user
        const user=await User.findOne({ email }).select('+password');

        if(!user) {
            return res.status(401).json({ success:false, message:'Invalid credentials' });
        }

        //Check if password matches
        const isMatch = await user.matchPassword(password);

        if(!isMatch) {
            return res.status(401).json({ success:false, message:'Invalid credentials' });
        }

        sendTokenResponse(user,200,res);

    } catch (err) {
        return res.status(500).json({ success:false, message: 'Server error during login' });
    }
}

const sendTokenResponse=(user,statusCode,res)=>{
    const token=user.getSignedJwtToken();

    const options={
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
        httpOnly: true
    };

    if(process.env.NODE_ENV==='production') {
        options.secure=true;
    }

    res.status(statusCode).cookie('token',token,options).json({
        success:true,
        token
    });
}

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe=async (req,res,next)=>{
    const user=await User.findById(req.user.id);

    res.status(200).json({
        success:true,
        data:user
    });
}

// @desc    Log user out / clear cookie
// @route   GET /api/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true
    });

    res.status(200).json({
        success: true,
        data: {}
    });
};

// @desc    Delete user account
// @route   DELETE /api/auth/delete
// @access  Private
exports.deleteMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await user.deleteOne();

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};
