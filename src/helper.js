export function checkHeading() {
        return /^(\*)(\*)(.*)\*$/.test(str)
    }

export function replaceHeadingStarts() {
    return str.replace(/^(\*)(\*)(\*)$/g,'')
}