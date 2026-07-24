"use client";

import React, { useState } from "react";
import Button from "@/components/ui/Button";
import { subscribeToNewsletter } from "@/lib/db/articles";

const NewsletterSignup: React.FC = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ message: string; isError?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setStatus(null);

    const res = await subscribeToNewsletter(email);
    setLoading(false);
    setStatus({ message: res.message, isError: !res.success });
    if (res.success) {
      setEmail("");
    }
  };

  return (
    <section className="bg-bg-secondary border-t border-b border-border">
      <div className="container py-8 sm:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 md:gap-6">
        {/* Text */}
        <div className="max-w-xl">
          <h2 className="text-[17px] sm:text-[18px] font-bold text-text-primary">
            Stay Informed. Stay Balanced.
          </h2>
          <p className="text-[13px] text-text-secondary mt-1 leading-snug">
            Get the top stories and bias analysis delivered to your inbox.
          </p>
        </div>

        {/* Form */}
        <div className="flex flex-col gap-1.5 w-full md:w-auto">
          <form
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto"
            onSubmit={handleSubmit}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="w-full sm:w-[260px] h-10 px-4 rounded-full border border-border bg-bg-primary text-[13px] text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-text-primary transition-colors shrink-0"
            />
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto shrink-0 justify-center h-10 min-w-[110px]"
            >
              {loading ? "Subscribing..." : "Subscribe"}
            </Button>
          </form>
          {status && (
            <p
              className={`text-[12px] px-2 ${status.isError ? "text-red-500" : "text-green-600 font-medium"
                }`}
            >
              {status.message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default NewsletterSignup;
