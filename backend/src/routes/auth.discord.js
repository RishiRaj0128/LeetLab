import express from 'express';
import passport from 'passport';

const router = express.Router();

router.get('/discord', passport.authenticate('discord'));

router.get('/discord/callback',
  passport.authenticate('discord', {
    successRedirect: '/api/v1/auth/success',
    failureRedirect: '/api/v1/auth/failure'
  })
);

export default router;
