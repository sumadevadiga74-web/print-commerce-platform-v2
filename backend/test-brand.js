const endpoint = "http://localhost:4200/graphql";

const email = "sumadevadiga74@gmail.com";
const password = process.env.ADMIN_PASSWORD;

if (!password) {
  console.log("ADMIN_PASSWORD is not set.");
  process.exit(1);
}

// Admin login
const loginResponse = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: `
      mutation Login($email: String!, $password: String!) {
        login(email: $email, password: $password) {
          token
          user {
            role
          }
        }
      }
    `,
    variables: { email, password },
  }),
});

const loginResult = await loginResponse.json();

if (loginResult.errors) {
  console.log("Login failed:", loginResult.errors[0].message);
  process.exit(1);
}

const token = loginResult.data.login.token;

console.log("Logged in as:", loginResult.data.login.user.role);

// Create initial brand settings
const response = await fetch(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    query: `
      mutation {
        updateBrandSettings(input: {
          brandName: "Print Commerce"
          tagline: "Your Printing Partner"
          email: "support@example.com"
          primaryColor: "#2563EB"
          secondaryColor: "#1E293B"
          currency: "INR"
        }) {
          id
          brandName
          tagline
          email
          primaryColor
          secondaryColor
          currency
        }
      }
    `,
  }),
});

const result = await response.json();

console.log("SAVED BRAND SETTINGS:");
console.log(JSON.stringify(result, null, 2));