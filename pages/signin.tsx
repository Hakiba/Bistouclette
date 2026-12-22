import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { Field, Message, TextLink } from "../components/ds";
import { AuthLayout } from "../components/site/AuthLayout";
import { readDrafts } from "../lib/pronoDrafts";
import { safeNext, signIn } from "../lib/session";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [drafts, setDrafts] = useState(0);
  const next = safeNext(router.query.next);

  useEffect(() => setDrafts(readDrafts().complete), []);

  return (
    <AuthLayout
      title='Connexion'
      submitLabel='Se connecter'
      busyLabel='Connexion…'
      intro={
        drafts > 0 && (
          <Message>
            {drafts > 1
              ? `Tes ${drafts} pronos sont gardés. Connecte-toi pour les enregistrer, tu reviens ensuite aux matchs.`
              : "Ton prono est gardé. Connecte-toi pour l’enregistrer, tu reviens ensuite aux matchs."}
          </Message>
        )
      }
      onSubmit={async () => {
        await signIn({ email, password });
        window.location.assign(next);
      }}
      links={
        <>
          <TextLink as={Link} href='/forgot-password'>
            Mot de passe oublié
          </TextLink>
          <TextLink as={Link} href={{ pathname: "/signup", query: next === "/" ? {} : { next } }}>
            Créer un compte
          </TextLink>
        </>
      }
    >
      <Field
        label='Email'
        type='email'
        autoComplete='email'
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Field
        label='Mot de passe'
        type='password'
        autoComplete='current-password'
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </AuthLayout>
  );
}
