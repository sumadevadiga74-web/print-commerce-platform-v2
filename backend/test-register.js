
const response = await fetch("http://localhost:4200/graphql", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    query: `
      mutation {
        register(
          name: "Test Customer"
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
console.log(JSON.stringify(result, null, 2));
