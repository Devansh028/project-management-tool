import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Input } from 'components/ui/Input';
import { Button } from 'components/ui/Button';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Eye, EyeOff, CheckCircle2, ShieldCheck, ShieldAlert, Shield, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  terms: z.boolean().refine(val => val === true, { message: 'You must accept the terms' })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const calculateStrength = (password) => {
  if (!password) return 0;
  let strength = 0;
  if (password.length >= 6) strength += 25;
  if (password.length >= 10) strength += 25;
  if (/[A-Z]/.test(password)) strength += 25;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) strength += 25;
  return strength;
};

const getStrengthColor = (score) => {
  if (score <= 25) return 'bg-[#EF4444]';
  if (score <= 50) return 'bg-[#F59E0B]';
  if (score <= 75) return 'bg-[#6D8196]';
  return 'bg-[#22C55E]';
};

const Signup = () => {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: { terms: false }
  });

  const watchPassword = watch("password", "");

  useEffect(() => {
    setPasswordStrength(calculateStrength(watchPassword));
  }, [watchPassword]);

  const onSubmit = async (data) => {
    try {
      await registerAuth(data.name, data.email, data.password);
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      toast.error(err.message || "Failed to register");
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-[#FFFFE3] dark:bg-[#111111] relative overflow-hidden transition-colors duration-500">
      
      {/* Background Orbs */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-[#C05800]/20 rounded-full blur-3xl opacity-50 animate-pulse pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-[#713600]/20 rounded-full blur-3xl opacity-50 animate-pulse delay-1000 pointer-events-none" />

      {/* Left Illustration Section (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 relative items-center justify-center order-2 lg:order-1 border-r border-[#CBCBCB] dark:border-[#303030] bg-[#FFFFFF] dark:bg-[#1A1A1A] z-10">
        <div className="max-w-lg text-center p-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="w-full h-80 rounded-2xl bg-gradient-to-tr from-[#38240D] to-[#713600] shadow-2xl relative overflow-hidden flex items-center justify-center p-8"
          >
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20" />
            <div className="grid grid-cols-2 gap-4 w-full h-full relative z-10">
               <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="bg-white/10 backdrop-blur-sm rounded-xl h-full border border-white/10 shadow-lg" />
               <div className="space-y-4 h-full flex flex-col">
                  <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="h-2/3 bg-white/20 backdrop-blur-sm rounded-xl border border-white/10 shadow-lg" />
                  <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }} className="flex-1 bg-white/10 backdrop-blur-sm rounded-xl border border-white/10 shadow-lg" />
               </div>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-12 text-left"
          >
            <h2 className="text-3xl font-bold tracking-tight text-[#4A4A4A] dark:text-[#FFFFFF]">Join the future of work.</h2>
            <p className="mt-4 text-lg text-[#6D8196] dark:text-[#BFBFBF]">
              Sign up today and get access to powerful tools that keep your team aligned and productive.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right Form Section */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-20 order-1 lg:order-2">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md glass p-8 sm:p-10 rounded-2xl shadow-xl border border-[#CBCBCB] dark:border-[#303030]"
        >
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-[#4A4A4A] dark:text-[#FFFFFF]">Create an account</h1>
            <p className="text-[#6D8196] dark:text-[#BFBFBF] text-sm">Let's get started with your free 14-day trial.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#4A4A4A] dark:text-[#FFFFFF]" htmlFor="name">Full Name</label>
              <Input 
                id="name" 
                type="text" 
                placeholder="John Doe" 
                {...register('name')}
                className={`bg-white dark:bg-[#1A1A1A] border-[#CBCBCB] dark:border-[#303030] focus-visible:ring-[#C05800] ${errors.name ? "border-[#EF4444] focus-visible:ring-[#EF4444]" : ""}`}
              />
              {errors.name && <p className="text-xs text-[#EF4444]">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#4A4A4A] dark:text-[#FFFFFF]" htmlFor="email">Email</label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com" 
                {...register('email')}
                className={`bg-white dark:bg-[#1A1A1A] border-[#CBCBCB] dark:border-[#303030] focus-visible:ring-[#C05800] ${errors.email ? "border-[#EF4444] focus-visible:ring-[#EF4444]" : ""}`}
              />
              {errors.email && <p className="text-xs text-[#EF4444]">{errors.email.message}</p>}
            </div>
            
            <div className="space-y-1.5 relative">
              <label className="text-sm font-medium text-[#4A4A4A] dark:text-[#FFFFFF]" htmlFor="password">Password</label>
              <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  {...register('password')}
                  className={`bg-white dark:bg-[#1A1A1A] border-[#CBCBCB] dark:border-[#303030] focus-visible:ring-[#C05800] pr-10 ${errors.password ? "border-[#EF4444] focus-visible:ring-[#EF4444]" : ""}`}
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6D8196] hover:text-[#4A4A4A] dark:hover:text-[#FFFFFF] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              
              {/* Password Strength Meter */}
              {watchPassword.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex gap-1 h-1 w-full rounded-full overflow-hidden bg-[#CBCBCB] dark:bg-[#303030]">
                    <div className={`h-full transition-all duration-300 w-1/4 ${passwordStrength >= 25 ? getStrengthColor(passwordStrength) : 'bg-transparent'}`} />
                    <div className={`h-full transition-all duration-300 w-1/4 ${passwordStrength >= 50 ? getStrengthColor(passwordStrength) : 'bg-transparent'}`} />
                    <div className={`h-full transition-all duration-300 w-1/4 ${passwordStrength >= 75 ? getStrengthColor(passwordStrength) : 'bg-transparent'}`} />
                    <div className={`h-full transition-all duration-300 w-1/4 ${passwordStrength >= 100 ? getStrengthColor(passwordStrength) : 'bg-transparent'}`} />
                  </div>
                  <div className="flex items-center text-xs text-[#6D8196] dark:text-[#BFBFBF]">
                    {passwordStrength <= 25 && <><ShieldAlert className="h-3 w-3 mr-1 text-[#EF4444]" /> Weak</>}
                    {passwordStrength > 25 && passwordStrength < 100 && <><Shield className="h-3 w-3 mr-1 text-[#F59E0B]" /> Good</>}
                    {passwordStrength >= 100 && <><ShieldCheck className="h-3 w-3 mr-1 text-[#22C55E]" /> Strong</>}
                  </div>
                </div>
              )}
              {errors.password && <p className="text-xs text-[#EF4444]">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5 relative">
              <label className="text-sm font-medium text-[#4A4A4A] dark:text-[#FFFFFF]" htmlFor="confirmPassword">Confirm Password</label>
              <div className="relative">
                <Input 
                  id="confirmPassword" 
                  type={showConfirmPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  {...register('confirmPassword')}
                  className={`bg-white dark:bg-[#1A1A1A] border-[#CBCBCB] dark:border-[#303030] focus-visible:ring-[#C05800] pr-10 ${errors.confirmPassword ? "border-[#EF4444] focus-visible:ring-[#EF4444]" : ""}`}
                />
                <button 
                  type="button" 
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6D8196] hover:text-[#4A4A4A] dark:hover:text-[#FFFFFF] transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-[#EF4444]">{errors.confirmPassword.message}</p>}
            </div>

            <div className="flex items-start space-x-2 pt-2">
              <input 
                type="checkbox" 
                id="terms" 
                {...register('terms')}
                className="mt-1 rounded border-[#CBCBCB] dark:border-[#303030] text-[#C05800] focus:ring-[#C05800] dark:bg-[#1A1A1A]" 
              />
              <label htmlFor="terms" className="text-xs font-medium leading-tight text-[#6D8196] dark:text-[#BFBFBF]">
                I agree to the <Link to="#" className="text-[#C05800] hover:text-[#713600] dark:hover:text-[#FDFBD4] transition-colors">Terms of Service</Link> and <Link to="#" className="text-[#C05800] hover:text-[#713600] dark:hover:text-[#FDFBD4] transition-colors">Privacy Policy</Link>
              </label>
            </div>
            {errors.terms && <p className="text-xs text-[#EF4444]">{errors.terms.message}</p>}

            <Button 
              type="submit" 
              className="w-full relative overflow-hidden transition-all h-11 bg-[#C05800] hover:bg-[#713600] text-white shadow-lg hover:shadow-xl mt-4 border-none" 
              disabled={isSubmitting || isSuccess}
            >
              <AnimatePresence mode="wait">
                {isSuccess ? (
                  <motion.div key="success" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-5 w-5" /> Account Created!
                  </motion.div>
                ) : isSubmitting ? (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
                  </motion.div>
                ) : (
                  <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    Create Account
                  </motion.div>
                )}
              </AnimatePresence>
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-[#6D8196] dark:text-[#BFBFBF]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#C05800] hover:text-[#713600] dark:hover:text-[#FDFBD4] transition-colors">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
      
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
    </div>
  );
};

export default Signup;
