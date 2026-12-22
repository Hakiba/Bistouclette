import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Field, Lead, TextLink } from "../components/ds";
import { AuthLayout } from "../components/site/AuthLayout";
import { safeNext, signUp } from "../lib/session";

const FIELDS = [
  { name: "firstName", label: "Prénom", autoComplete: "given-name" },
  { name: "lastName", label: "Nom", autoComplete: "family-name" },
  { name: "username", label: "Pseudo", autoComplete: "username" },
  { name: "email", label: "Email", autoComplete: "email", type: "email" },
  { name: "password", label: "Mot de passe", autoComplete: "new-password", type: "password" },
] as const;

export default function SignUpPage() {
  const router = useRouter();
  const [values, setValues] = useState({ firstName: "", lastName: "", username: "", email: "", password: "" });
  const next = safeNext(router.query.next);

  return (
    <AuthLayout
      title='Créer un compte'
      submitLabel='Créer mon compte'
      busyLabel='Création du compte…'
      intro={<Lead>Gratuit, pour enregistrer tes pronos et avoir ton maillot au classement.</Lead>}
      onSubmit={async () => {
        await signUp(values);
        window.location.assign(next);
      }}
      links={
        <TextLink as={Link} href={{ pathname: "/signin", query: next === "/" ? {} : { next } }}>
          J’ai déjà un compte
        </TextLink>
      }
    >
      {FIELDS.map(({ name, ...field }) => (
        <Field
          key={name}
          {...field}
          required
          value={values[name]}
          onChange={(event) => {
            const { value } = event.target;
            setValues((current) => ({ ...current, [name]: value }));
          }}
        />
      ))}
    </AuthLayout>
  );
}
