require('dotenv').config();

const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());


function formatPhone(phone) {
    // Remove spaces
    phone = phone.replace(/\s+/g, '');

    // Convert 07XXXXXXXX -> 2547XXXXXXXX
    if (phone.startsWith('0')) {
        return '254' + phone.substring(1);
    }

    // Convert +254XXXXXXXXX -> 254XXXXXXXXX
    if (phone.startsWith('+254')) {
        return phone.substring(1);
    }

    return phone;
}

        //Initialize Payment

app.post('/initialize-payment', async (req, res) => {
    try {
        const { phone, amount, name } = req.body;

        if (!phone) {
            return res.status(400).json({
                status: false,
                message: 'Phone number is required',
            });
        }

        if (!amount) {
            return res.status(400).json({
                status: false,
                message: 'Amount is required',
            });
        }


        const formattedPhone = formatPhone(phone);

        const email = `${formattedPhone}@gasapp.com`;


        //Initialize Transaction

        const response = await axios.post(
            'https://api.paystack.co/transaction/initialize',
            {
                email: email,
                amount: amount,
                currency: 'KES',

                metadata: {
                    phone: formattedPhone,
                    name: name || 'Customer',

                    custom_fields: [
                        {
                            display_name: 'Phone Number',
                            variable_name: 'phone_number',
                            value: formattedPhone,
                        },
                        {
                            display_name: 'Customer Name',
                            variable_name: 'customer_name',
                            value: name || 'Customer',
                        },
                    ],
                },
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        
        //Success Response
        

        return res.status(200).json({
            status: true,
            message: 'Payment initialized successfully',
            data: response.data.data,
        });

    } catch (error) {

        console.log(
            'PAYSTACK ERROR:',
            error.response?.data || error.message
        );

        return res.status(500).json({
            status: false,
            message: 'Payment initialization failed',
            error: error.response?.data || error.message,
        });
    }
});


        //Verify Payment


app.get('/verify-payment/:reference', async (req, res) => {
    try {

        const { reference } = req.params;

        const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${reference}`,
            {
                headers: {
                    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                },
            }
        );

        return res.status(200).json({
            status: true,
            message: 'Payment verified successfully',
            data: response.data.data,
        });

    } catch (error) {

        console.log(
            'VERIFY ERROR:',
            error.response?.data || error.message
        );

        return res.status(500).json({
            status: false,
            message: 'Payment verification failed',
            error: error.response?.data || error.message,
        });
    }
});


        //Root Route

app.get('/', (req, res) => {
    res.send('Paystack backend is running...');
});


    //Start Server

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
