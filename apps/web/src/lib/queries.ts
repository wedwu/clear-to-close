import { graphql } from "../generated/gql.ts";

export const PipelineQuery = graphql(`
  query Pipeline($owner: Party, $search: String) {
    loans(owner: $owner, search: $search) {
      id
      borrower
      property
      amountCents
      daysToClose
      stepsInSequence
      clearedCount
      totalCount
      nextStep {
        id
        label
        owner
      }
      rules {
        id
        label
        passed
      }
    }
  }
`);

// Every mutation returns this whole fragment. One change can move rules, conditions and counts
// together, and the normalized cache then updates each screen without a refetch.
export const LoanFields = graphql(`
  fragment LoanFields on Loan {
    id
    borrower
    property
    program
    amountCents
    ratePercent
    monthlyPaymentCents
    daysToClose
    stepsInSequence
    clearedCount
    totalCount
    nextStep {
      id
      label
      owner
    }
    conditions {
      id
      label
      detail
      owner
      status
      dependsOn
      documentId
      addedByRule
    }
    documents {
      id
      title
      issuer
      unreviewedCount
      lines {
        label
        printed
        fieldId
      }
      fields {
        id
        label
        kind
        extracted
        value
        confidence
        status
      }
    }
    rules {
      id
      label
      actual
      limit
      isMaximum
      unit
      passed
    }
  }
`);

export const LoanQuery = graphql(`
  query Loan($id: ID!) {
    loan(id: $id) {
      ...LoanFields
    }
  }
`);

export const AcceptField = graphql(`
  mutation AcceptField($id: ID!) {
    loan: acceptField(id: $id) {
      ...LoanFields
    }
  }
`);

export const CorrectField = graphql(`
  mutation CorrectField($id: ID!, $value: String!) {
    loan: correctField(id: $id, value: $value) {
      ...LoanFields
    }
  }
`);

export const ClearCondition = graphql(`
  mutation ClearCondition($id: ID!) {
    loan: clearCondition(id: $id) {
      ...LoanFields
    }
  }
`);

export const ReopenCondition = graphql(`
  mutation ReopenCondition($id: ID!) {
    loan: reopenCondition(id: $id) {
      ...LoanFields
    }
  }
`);
