import readline from "node:readline/promises";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

try {
  const password = await rl.question("Enter admin password: ");

  const loginResponse = await fetch("http://localhost:4200/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `mutation Login($email: String!, $password: String!) {
        login(email: $email, password: $password) {
          token
        }
      }`,
      variables: {
        email: "sumadevadiga74@gmail.com",
        password,
      },
    }),
  });

  const loginResult = await loginResponse.json();
  const token = loginResult.data?.login?.token;

  if (!token) {
    console.log("Login failed:", loginResult.errors?.[0]?.message);
  } else {
    const response = await fetch("http://localhost:4200/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `mutation {
          updateDesignStatus(
           id: "6ae6e7f0d4c2c6995a4e02dd",
           status: rejected
          ) {
            id
            designName
            status
          }
        }`,
      }),
    });

    console.log(JSON.stringify(await response.json(), null, 2));
  }
} catch (error) {
  console.log("Test failed:", error.message);
} finally {
  rl.close();
}