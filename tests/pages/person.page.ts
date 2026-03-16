import { Page, Locator, expect } from '@playwright/test';

/**
 * Person Page Object Model
 * Handles interactions with the Person CRUD operations UI
 */
export class PersonPage {
  readonly page: Page;

  // Navigation
  readonly personListLink: Locator;
  readonly homeLink: Locator;

  // Form elements
  readonly fullNameInput: Locator;
  readonly addressInput: Locator;
  readonly ageInput: Locator;
  readonly submitButton: Locator;
  readonly cancelButton: Locator;

  // List/Table elements
  readonly personTable: Locator;
  readonly addNewButton: Locator;
  readonly editButtons: Locator;
  readonly deleteButtons: Locator;

  // Modal/Dialog elements
  readonly confirmDeleteButton: Locator;
  readonly cancelDeleteButton: Locator;

  // Notification elements
  readonly successToast: Locator;
  readonly errorToast: Locator;
  readonly loadingSpinner: Locator;

  constructor(page: Page) {
    this.page = page;

    // Navigation
    this.personListLink = page.locator('a[href*="/person"]').first();
    this.homeLink = page.locator('a[href*="/home"]').first();

    // Form elements - using name attributes based on controller expectations
    this.fullNameInput = page.locator('input[name="FullName"], #FullName, [data-field="fullname"]');
    this.addressInput = page.locator('input[name="Address"], #Address, [data-field="address"]');
    this.ageInput = page.locator('input[name="Age"], #Age, [data-field="age"]');
    this.submitButton = page.locator('button[type="submit"], input[type="submit"], .btn-primary:has-text("Save"), .btn-primary:has-text("Create")');
    this.cancelButton = page.locator('button:has-text("Cancel"), .btn-secondary:has-text("Cancel")');

    // List/Table elements
    this.personTable = page.locator('table, .dataTables_wrapper, #personTable');
    this.addNewButton = page.locator('button:has-text("Add"), a:has-text("Add New"), .btn:has-text("Create"), .btn:has-text("Add Person")');
    this.editButtons = page.locator('.btn-edit, a[href*="edit"], button:has-text("Edit")');
    this.deleteButtons = page.locator('.btn-delete, button:has-text("Delete")');

    // Modal/Dialog elements
    this.confirmDeleteButton = page.locator('.modal button:has-text("Confirm"), .modal button:has-text("Yes")');
    this.cancelDeleteButton = page.locator('.modal button:has-text("Cancel"), .modal button:has-text("No")');

    // Notification elements
    this.successToast = page.locator('.toast-success, .alert-success, .toastr-success');
    this.errorToast = page.locator('.toast-error, .alert-danger, .toastr-error');
    this.loadingSpinner = page.locator('.loading, .spinner, [data-loading]');
  }

  /**
   * Navigate to person list page
   */
  async navigateToPersonList() {
    await this.page.goto('/api/person');
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Navigate to home page
   */
  async navigateToHome() {
    await this.page.goto('/api/home');
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Fill in the create/edit person form
   */
  async fillPersonForm(fullName: string, address: string, age: number) {
    await this.fullNameInput.fill(fullName);
    await this.addressInput.fill(address);
    await this.ageInput.fill(age.toString());
  }

  /**
   * Submit the person form
   */
  async submitForm() {
    await this.submitButton.click();
    // Wait for network request to complete
    await this.page.waitForResponse(
      response => response.url().includes('/person/create') || response.url().includes('/person/update'),
      { timeout: 10000 }
    ).catch(() => {
      // Response might have already completed, continue
    });
  }

  /**
   * Click the add new person button
   */
  async clickAddNew() {
    await this.addNewButton.click();
  }

  /**
   * Create a new person record
   */
  async createPerson(fullName: string, address: string, age: number) {
    await this.clickAddNew();
    await this.fillPersonForm(fullName, address, age);
    await this.submitForm();
  }

  /**
   * Verify success notification is displayed
   */
  async verifySuccessNotification() {
    await expect(this.successToast).toBeVisible({ timeout: 5000 });
  }

  /**
   * Verify error notification is displayed
   */
  async verifyErrorNotification() {
    await expect(this.errorToast).toBeVisible({ timeout: 5000 });
  }

  /**
   * Verify person exists in the table
   */
  async verifyPersonInTable(fullName: string) {
    const personRow = this.page.locator(`tr:has-text("${fullName}")`);
    await expect(personRow).toBeVisible({ timeout: 5000 });
  }

  /**
   * Get the count of persons in the table
   */
  async getPersonCount(): Promise<number> {
    const rows = this.page.locator('table tbody tr');
    return await rows.count();
  }

  /**
   * Wait for table to load
   */
  async waitForTableLoad() {
    await this.page.waitForLoadState('networkidle');
    // Wait for DataTables to initialize if used
    await this.page.waitForTimeout(500);
  }

  /**
   * Delete a person by name
   */
  async deletePerson(fullName: string) {
    const personRow = this.page.locator(`tr:has-text("${fullName}")`);
    const deleteBtn = personRow.locator('.btn-delete, button:has-text("Delete")');
    await deleteBtn.click();

    // Confirm deletion if modal appears
    if (await this.confirmDeleteButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.confirmDeleteButton.click();
    }
  }

  /**
   * Edit a person by name
   */
  async editPerson(fullName: string) {
    const personRow = this.page.locator(`tr:has-text("${fullName}")`);
    const editBtn = personRow.locator('.btn-edit, a[href*="edit"], button:has-text("Edit")');
    await editBtn.click();
  }

  /**
   * Clear all form fields
   */
  async clearForm() {
    await this.fullNameInput.clear();
    await this.addressInput.clear();
    await this.ageInput.clear();
  }

  /**
   * Get form validation errors
   */
  async getValidationErrors(): Promise<string[]> {
    const errorElements = this.page.locator('.invalid-feedback, .error-message, .field-error');
    const errors: string[] = [];
    const count = await errorElements.count();

    for (let i = 0; i < count; i++) {
      const text = await errorElements.nth(i).textContent();
      if (text) errors.push(text.trim());
    }

    return errors;
  }
}
