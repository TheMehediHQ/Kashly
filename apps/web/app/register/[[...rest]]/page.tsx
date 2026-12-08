"use client";

import { SignUp } from "@clerk/nextjs";

const Register = () => {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-[#FFFFFF]">
      <SignUp />
    </div>
  );
};

export default Register;
