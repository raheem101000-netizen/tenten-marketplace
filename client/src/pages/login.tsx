import { useLocation } from "wouter";
import mixpanel from "@/lib/mixpanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { LogoTenOnTen } from "@/components/LogoTenOnTen";
import { queryClient } from "@/lib/queryClient";
import { chooseToBrowse, takeReturnTo, withNext } from "@/lib/authPrompt";


const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { refetchUser } = useAuth();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const res = await apiRequest('POST', '/api/auth/login', {
        email: data.email,
        password: data.password,
        rememberMe: data.rememberMe,
      });
      return res;
    },
    onSuccess: async (data) => {
      mixpanel.identify(String(data.user?.id));
      mixpanel.track("Login");
      // Clear the user query cache to ensure the next fetch gets the fresh session
      queryClient.setQueryData(['/api/auth/me'], data.user);

      // Invalidate admin check so it refetches with new auth
      queryClient.invalidateQueries({ queryKey: ['/api/admin/check'] });

      toast({
        title: "Welcome back!",
        description: "You've successfully logged in.",
      });

      // Back to the page the visitor was on before logging in (home if none)
      setLocation(takeReturnTo());
    },
    onError: (error: any) => {
      // Handle unverified email response
      if (error.status === 403 && error.unverified) {
        toast({
          title: "Email not verified",
          description: "Please verify your email before logging in.",
          variant: "destructive",
        });
        // Navigate to check-email page with email pre-filled
        const email = form.getValues("email");
        setLocation(`/check-email?email=${encodeURIComponent(email)}`);
      } else {
        toast({
          title: "Login failed",
          description: error.message || "Invalid email or password.",
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center py-8 px-4 bg-black relative overflow-hidden">
      {/* Particles Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-gradient-radial from-violet-500/20 via-fuchsia-500/10 to-transparent blur-[80px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-gradient-radial from-blue-500/20 via-cyan-500/10 to-transparent blur-[80px] animate-pulse [animation-delay:1s]" />
      </div>

      <div className="flex flex-col items-center w-full max-w-[360px] relative z-10 animate-fade-in">
        {/* Responsive Logo Container - Scales up on desktop */}
        <div className="md:scale-125 transition-transform duration-500">
          <LogoTenOnTen size={300} />
        </div>

        {/* Glass Form Container */}
        <div className="w-full mt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-5">
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="animate-slide-up [animation-delay:100ms] flex flex-col items-center">
                      <span className="text-white/70 text-[11px] font-medium tracking-widest uppercase mb-2">
                        EMAIL:
                      </span>
                      <FormControl>
                        <Input
                          type="email"
                          className="w-[280px] bg-white/90 text-black border-0 rounded-full h-10 text-center text-sm px-4 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-0 transition-all duration-300 hover:bg-white focus:bg-white shadow-inner"
                          {...field}
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage className="text-red-400 mt-1 text-xs text-center" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="animate-slide-up [animation-delay:200ms] flex flex-col items-center">
                      <span className="text-white/70 text-[11px] font-medium tracking-widest uppercase mb-2">
                        PASSWORD:
                      </span>
                      <FormControl>
                        <Input
                          type="password"
                          className="w-[280px] bg-white/90 text-black border-0 rounded-full h-10 text-center text-sm px-4 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-0 transition-all duration-300 hover:bg-white focus:bg-white shadow-inner"
                          {...field}
                          data-testid="input-password"
                        />
                      </FormControl>
                      <FormMessage className="text-red-400 mt-1 text-xs text-center" />
                    </FormItem>
                  )}
                />

                {/* Remember Me and Forgot Password */}
                <div className="flex items-center justify-between w-[280px] mx-auto animate-slide-up [animation-delay:250ms]">
                  <FormField
                    control={form.control}
                    name="rememberMe"
                    render={({ field }) => (
                      <label className="flex items-center gap-2 cursor-pointer text-white/70 text-xs">
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="w-4 h-4 rounded border-white/30 bg-white/10 text-primary focus:ring-primary/50"
                        />
                        Remember me
                      </label>
                    )}
                  />
                  <button
                    type="button"
                    className="text-white/70 text-xs hover:text-white hover:underline transition-colors"
                    onClick={() => setLocation("/forgot-password")}
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="flex justify-center pt-4 animate-slide-up [animation-delay:300ms]">
                  <Button
                    type="submit"
                    className="w-[200px] bg-gradient-to-b from-gray-400 to-gray-600 text-white font-medium uppercase tracking-widest rounded-full h-9 text-xs border-2 border-white/30 hover:from-gray-300 hover:to-gray-500 hover:border-white/50 transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-white/10 active:scale-95"
                    disabled={loginMutation.isPending}
                    data-testid="button-login"
                  >
                    {loginMutation.isPending ? "ENTERING..." : "ENTER"}
                  </Button>
                </div>
                <div className="flex justify-center pt-3 animate-slide-up [animation-delay:350ms]">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-[200px] bg-transparent text-gray-200 font-medium uppercase tracking-widest rounded-full h-9 text-xs border-2 border-white/30 hover:bg-white/10 hover:text-white hover:border-white/50 transition-all duration-300 hover:scale-105 active:scale-95"
                    onClick={() => { chooseToBrowse(); setLocation(takeReturnTo()); }}
                    data-testid="button-just-browse"
                  >
                    Just browse
                  </Button>
                </div>
              </div>

              <div className="text-center text-xs text-gray-400 pt-2 animate-slide-up [animation-delay:400ms]">
                Don't have an account?{" "}
                <button
                  type="button"
                  className="text-white underline-offset-4 hover:underline hover:text-primary transition-colors"
                  onClick={() => setLocation(withNext("/register"))}
                  data-testid="link-register"
                >
                  Create account
                </button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
