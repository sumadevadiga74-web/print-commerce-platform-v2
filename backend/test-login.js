
const response = await fetch("http://localhost:4200/graphql", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    query: `
      mutation {
        login(
          email: "testcustomer@example.com"
          password: "TestPass123!"
        ) {
          token
          user {
            id
            name
            email
            role
          }
        }
      }
    `,
  }),
});

const result = await response.json();

if (result.data?.login) {
  console.log("LOGIN SUCCESSFUL!");
  console.log("User:", result.data.login.user);
  console.log("JWT token generated:", Boolean(result.data.login.token));
} else {
  console.log(result);
}
