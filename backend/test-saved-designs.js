import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = readline.createInterface({ input, output });

const email = await rl.question("Enter your admin email: ");
const password = await rl.question("Enter your admin password: ");
rl.close();

const API_URL = "http://localhost:4200/graphql";

try {
  const loginResponse = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `
        mutation Login($email: String!, $password: String!) {
          login(email: $email, password: $password) {
            token
          }
        }
      `,
      variables: { email, password },
    }),
  });

  const loginResult = await loginResponse.json();

  if (loginResult.errors || !loginResult.data?.login?.token) {
    console.log("Login failed:", loginResult.errors?.[0]?.message);
    process.exit(1);
  }

  const token = loginResult.data.login.token;

  const designsResponse = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      query: `
        query {
          myDesigns {
            id
            designName
            productId
            status
            createdAt
          }
        }
      `,
    }),
  });

  const designsResult = await designsResponse.json();

  if (designsResult.errors) {
    console.log("Error:", designsResult.errors[0].message);
  } else {
    console.log("\nSAVED DESIGNS:");
    console.log(JSON.stringify(designsResult.data.myDesigns, null, 2));
    console.log("\nTotal saved designs:", designsResult.data.myDesigns.length);
  }
} catch (error) {
  console.log("Test failed:", error.message);
}