"use client";

import { SignUp } from "@clerk/nextjs";

const Register = () => {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-[#0A0E0C]">
      <SignUp />
    </div>
  );
};

export default Register;
