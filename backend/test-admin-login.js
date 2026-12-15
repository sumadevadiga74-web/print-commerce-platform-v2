
import readline from "node:readline/promises";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

try {
  const password = await rl.question("Enter admin password: ");

  const response = await fetch("http://localhost:4200/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `
        mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            user {
              name
              email
              role
            }
            token
          }
        }
      `,
      variables: {
        email: "sumadevadiga74@gmail.com",
        password,
      },
    }),
  });

  const result = await response.json();

  if (result.data?.login) {
    console.log("\nADMIN LOGIN SUCCESSFUL!");
    console.log("User:", result.data.login.user);
    console.log("JWT token generated:", Boolean(result.data.login.token));
  } else {
    console.log("\nLOGIN FAILED:");
    console.log(result.errors?.[0]?.message);
  }
} catch (error) {
  console.log("Test failed:", error.message);
} finally {
  rl.close();
}
