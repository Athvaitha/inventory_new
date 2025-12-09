import openpyxl
import os
import glob

def replace_currency_symbol(filename):
    print(f"Processing {filename}...")
    try:
        wb = openpyxl.load_workbook(filename)
        modified = False
        for sheet in wb.worksheets:
            # print(f"  Scanning sheet: {sheet.title}")
            for row in sheet.iter_rows():
                for cell in row:
                    # 1. Check String Values
                    if isinstance(cell.value, str) and '$' in cell.value:
                        new_value = cell.value.replace('$', '₹')
                        if cell.value != new_value:
                            cell.value = new_value
                            modified = True
                            
                    # 2. Check Number Formats
                    # Currency formats usually contain '$' or '[$$-...]'
                    if cell.number_format and '$' in cell.number_format:
                        # Replace $ with ₹
                        new_fmt = cell.number_format.replace('$', '₹')
                        
                        if new_fmt != cell.number_format:
                            cell.number_format = new_fmt
                            modified = True

        if modified:
            wb.save(filename)
            print(f"  [SUCCESS] Saved changes to {filename}")
        else:
            print(f"  [INFO] No dollar symbols found in {filename}")
            
    except Exception as e:
        print(f"  [ERROR] Failed to process {filename}: {e}")

if __name__ == "__main__":
    files = glob.glob("*.xlsx")
    print(f"Found files: {files}")
    for f in files:
        if not f.startswith("~$"): # Ignore temporary lock files
            replace_currency_symbol(f)
