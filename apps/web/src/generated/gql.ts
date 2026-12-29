/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  query Pipeline($owner: Party, $search: String) {\n    loans(owner: $owner, search: $search) {\n      id\n      borrower\n      property\n      amountCents\n      daysToClose\n      stepsInSequence\n      clearedCount\n      totalCount\n      nextStep {\n        id\n        label\n        owner\n      }\n      rules {\n        id\n        label\n        passed\n      }\n    }\n  }\n": typeof types.PipelineDocument,
    "\n  fragment LoanFields on Loan {\n    id\n    borrower\n    property\n    program\n    amountCents\n    ratePercent\n    monthlyPaymentCents\n    daysToClose\n    stepsInSequence\n    clearedCount\n    totalCount\n    nextStep {\n      id\n      label\n      owner\n    }\n    conditions {\n      id\n      label\n      detail\n      owner\n      status\n      dependsOn\n      documentId\n      addedByRule\n    }\n    documents {\n      id\n      title\n      issuer\n      unreviewedCount\n      lines {\n        label\n        printed\n        fieldId\n      }\n      fields {\n        id\n        label\n        kind\n        extracted\n        value\n        confidence\n        status\n      }\n    }\n    rules {\n      id\n      label\n      actual\n      limit\n      isMaximum\n      unit\n      passed\n    }\n  }\n": typeof types.LoanFieldsFragmentDoc,
    "\n  query Loan($id: ID!) {\n    loan(id: $id) {\n      ...LoanFields\n    }\n  }\n": typeof types.LoanDocument,
    "\n  mutation AcceptField($id: ID!) {\n    loan: acceptField(id: $id) {\n      ...LoanFields\n    }\n  }\n": typeof types.AcceptFieldDocument,
    "\n  mutation CorrectField($id: ID!, $value: String!) {\n    loan: correctField(id: $id, value: $value) {\n      ...LoanFields\n    }\n  }\n": typeof types.CorrectFieldDocument,
    "\n  mutation ClearCondition($id: ID!) {\n    loan: clearCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n": typeof types.ClearConditionDocument,
    "\n  mutation ReopenCondition($id: ID!) {\n    loan: reopenCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n": typeof types.ReopenConditionDocument,
};
const documents: Documents = {
    "\n  query Pipeline($owner: Party, $search: String) {\n    loans(owner: $owner, search: $search) {\n      id\n      borrower\n      property\n      amountCents\n      daysToClose\n      stepsInSequence\n      clearedCount\n      totalCount\n      nextStep {\n        id\n        label\n        owner\n      }\n      rules {\n        id\n        label\n        passed\n      }\n    }\n  }\n": types.PipelineDocument,
    "\n  fragment LoanFields on Loan {\n    id\n    borrower\n    property\n    program\n    amountCents\n    ratePercent\n    monthlyPaymentCents\n    daysToClose\n    stepsInSequence\n    clearedCount\n    totalCount\n    nextStep {\n      id\n      label\n      owner\n    }\n    conditions {\n      id\n      label\n      detail\n      owner\n      status\n      dependsOn\n      documentId\n      addedByRule\n    }\n    documents {\n      id\n      title\n      issuer\n      unreviewedCount\n      lines {\n        label\n        printed\n        fieldId\n      }\n      fields {\n        id\n        label\n        kind\n        extracted\n        value\n        confidence\n        status\n      }\n    }\n    rules {\n      id\n      label\n      actual\n      limit\n      isMaximum\n      unit\n      passed\n    }\n  }\n": types.LoanFieldsFragmentDoc,
    "\n  query Loan($id: ID!) {\n    loan(id: $id) {\n      ...LoanFields\n    }\n  }\n": types.LoanDocument,
    "\n  mutation AcceptField($id: ID!) {\n    loan: acceptField(id: $id) {\n      ...LoanFields\n    }\n  }\n": types.AcceptFieldDocument,
    "\n  mutation CorrectField($id: ID!, $value: String!) {\n    loan: correctField(id: $id, value: $value) {\n      ...LoanFields\n    }\n  }\n": types.CorrectFieldDocument,
    "\n  mutation ClearCondition($id: ID!) {\n    loan: clearCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n": types.ClearConditionDocument,
    "\n  mutation ReopenCondition($id: ID!) {\n    loan: reopenCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n": types.ReopenConditionDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Pipeline($owner: Party, $search: String) {\n    loans(owner: $owner, search: $search) {\n      id\n      borrower\n      property\n      amountCents\n      daysToClose\n      stepsInSequence\n      clearedCount\n      totalCount\n      nextStep {\n        id\n        label\n        owner\n      }\n      rules {\n        id\n        label\n        passed\n      }\n    }\n  }\n"): (typeof documents)["\n  query Pipeline($owner: Party, $search: String) {\n    loans(owner: $owner, search: $search) {\n      id\n      borrower\n      property\n      amountCents\n      daysToClose\n      stepsInSequence\n      clearedCount\n      totalCount\n      nextStep {\n        id\n        label\n        owner\n      }\n      rules {\n        id\n        label\n        passed\n      }\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment LoanFields on Loan {\n    id\n    borrower\n    property\n    program\n    amountCents\n    ratePercent\n    monthlyPaymentCents\n    daysToClose\n    stepsInSequence\n    clearedCount\n    totalCount\n    nextStep {\n      id\n      label\n      owner\n    }\n    conditions {\n      id\n      label\n      detail\n      owner\n      status\n      dependsOn\n      documentId\n      addedByRule\n    }\n    documents {\n      id\n      title\n      issuer\n      unreviewedCount\n      lines {\n        label\n        printed\n        fieldId\n      }\n      fields {\n        id\n        label\n        kind\n        extracted\n        value\n        confidence\n        status\n      }\n    }\n    rules {\n      id\n      label\n      actual\n      limit\n      isMaximum\n      unit\n      passed\n    }\n  }\n"): (typeof documents)["\n  fragment LoanFields on Loan {\n    id\n    borrower\n    property\n    program\n    amountCents\n    ratePercent\n    monthlyPaymentCents\n    daysToClose\n    stepsInSequence\n    clearedCount\n    totalCount\n    nextStep {\n      id\n      label\n      owner\n    }\n    conditions {\n      id\n      label\n      detail\n      owner\n      status\n      dependsOn\n      documentId\n      addedByRule\n    }\n    documents {\n      id\n      title\n      issuer\n      unreviewedCount\n      lines {\n        label\n        printed\n        fieldId\n      }\n      fields {\n        id\n        label\n        kind\n        extracted\n        value\n        confidence\n        status\n      }\n    }\n    rules {\n      id\n      label\n      actual\n      limit\n      isMaximum\n      unit\n      passed\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query Loan($id: ID!) {\n    loan(id: $id) {\n      ...LoanFields\n    }\n  }\n"): (typeof documents)["\n  query Loan($id: ID!) {\n    loan(id: $id) {\n      ...LoanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AcceptField($id: ID!) {\n    loan: acceptField(id: $id) {\n      ...LoanFields\n    }\n  }\n"): (typeof documents)["\n  mutation AcceptField($id: ID!) {\n    loan: acceptField(id: $id) {\n      ...LoanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CorrectField($id: ID!, $value: String!) {\n    loan: correctField(id: $id, value: $value) {\n      ...LoanFields\n    }\n  }\n"): (typeof documents)["\n  mutation CorrectField($id: ID!, $value: String!) {\n    loan: correctField(id: $id, value: $value) {\n      ...LoanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ClearCondition($id: ID!) {\n    loan: clearCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n"): (typeof documents)["\n  mutation ClearCondition($id: ID!) {\n    loan: clearCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReopenCondition($id: ID!) {\n    loan: reopenCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n"): (typeof documents)["\n  mutation ReopenCondition($id: ID!) {\n    loan: reopenCondition(id: $id) {\n      ...LoanFields\n    }\n  }\n"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;