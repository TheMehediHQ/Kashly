"use client";

import { SignUp } from "@clerk/nextjs";

const Register = () => {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-[#110F0E]">
      <SignUp />
    </div>
  );
};

export default Register;
