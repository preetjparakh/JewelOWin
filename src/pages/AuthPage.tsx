import { FormEvent, useState } from "react";
import { useAuth } from "../lib/auth";

type AuthMode = "sign-in" | "sign-up";

export function AuthPage() {
  const { signIn, signUp, isLoading } = useAuth();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const result =
      mode === "sign-in"
        ? await signIn(email.trim(), password)
        : await signUp(username.trim(), email.trim(), password);

    if (result) {
      setError(result);
    }

    setIsSubmitting(false);
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <p className="eyebrow">JewelO</p>
        <h1>Welcome to JewelO</h1>
        <p className="auth-tagline">Where Every Gram Count, Clear Accounts, Smart Control</p>
        <p className="muted">
          Sign in to continue to your personal jewellery business workspace.
        </p>

        <div className="segmented-grid">
          <button
            className={mode === "sign-in" ? "segment-button active" : "segment-button"}
            type="button"
            onClick={() => setMode("sign-in")}
          >
            Sign In
          </button>
          <button
            className={mode === "sign-up" ? "segment-button active" : "segment-button"}
            type="button"
            onClick={() => setMode("sign-up")}
          >
            Create Account
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          {mode === "sign-up" ? (
            <label>
              <span>Username</span>
              <input
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose a username"
              />
            </label>
          ) : null}

          <label>
            <span>Email</span>
            <input
              autoComplete="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter email"
            />
          </label>

          <label>
            <span>Password</span>
            <input
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
            />
          </label>

          {error ? <div className="auth-error">{error}</div> : null}

          <button className="primary-button" disabled={isSubmitting || isLoading} type="submit">
            {isSubmitting
              ? "Please wait..."
              : mode === "sign-in"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
